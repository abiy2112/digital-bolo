# SPEC: Integrated Digital Bolo & Roadside Compliance Verification System

## 1. Project Context & Scope
- **Domain:** Annual vehicle technical inspection (Bolo) certification and roadside verification in Addis Ababa, Ethiopia (DVLCA / Transport Bureau).
- **Stack:** Next.js (App Router, React, TypeScript, Tailwind CSS), `pg` (node-postgres with parameterized SQL queries), Supabase (PostgreSQL 16), `bcryptjs`, `jose` (JWT in HTTP-only cookies).
- **CRITICAL — Auth Rule:** Do NOT use Supabase Auth (`auth.users`). Authenticate strictly against our own `user_accounts` table using BCrypt + role-scoped JWTs to match the SDS ER diagram.
- **STRICTLY OUT OF SCOPE (Do NOT build):** Traffic ticketing/fines, driver's license checks, third-party insurance API lookup, online payment gateways, custom police hardware.

## 2. Documented Changes for README.md
The `README.md` MUST include a clear "Changes from Initial Proposal & SDS" section documenting:
1. **Backend Stack Adaptation:** Changed backend from Java to Next.js (TypeScript) API Routes to fit the 1-semester timeline and 0-Birr free cloud hosting constraint, while preserving 100% of the React frontend, PostgreSQL 16 3NF schema, parameterized queries, BCrypt hashing, and JWT security design.
2. **Database Hosting:** Deployed PostgreSQL 16 on Supabase (free tier) for shared team access and automated backups.
3. **Scope Refinement:** Removed digital ticketing, driver's license checks, and insurance lookups after stakeholder interviews confirmed AATMA already operates a tablet enforcement system for those tasks.
4. **Demo Enhancement:** Added a manual "Run Expiry Alert Scan" button in the Admin dashboard to demonstrate 30/15/7-day bilingual alerts live during thesis defense.

## 3. User Roles (`user_accounts.role`)
1. `Admin` — Transport Bureau / DVLCA Admin (Registry CRUD, Bolo approval, compliance reports, audit trail, alert scan).
2. `BoloStaff` — Accredited Private Bolo Center Staff (Vehicle lookup by plate, 6-point mechanical/emission test submission).
3. `Officer` — Traffic Police Officer (Zero-training mobile browser plate/QR Bolo lookup, read-only).
4. `Owner` — Vehicle Owner / Driver (Digital Bolo Wallet, QR card, inspection history, 30/15/7-day alerts).

## 4. PostgreSQL 16 Schema (3NF — Exact SDS Match)
All PKs are `UUID DEFAULT gen_random_uuid()`. Core compliance FKs use `ON DELETE RESTRICT ON UPDATE CASCADE`; `expiry_alerts` FKs use `ON DELETE CASCADE`.

1. `user_accounts`: `user_id` PK, `full_name` VARCHAR(120) NOT NULL, `phone_number` VARCHAR(20) UQ NOT NULL, `email` VARCHAR(120) UQ NOT NULL, `password_hash` VARCHAR(255) NOT NULL, `role` VARCHAR(15) CHECK IN ('Admin','BoloStaff','Officer','Owner'), `preferred_lang` CHAR(2) DEFAULT 'EN' CHECK IN ('EN','AM'), `is_active` BOOLEAN DEFAULT TRUE, `created_at` TIMESTAMPTZ DEFAULT NOW(). Indexes: `idx_users_role`, `uq_users_phone`.
2. `vehicle_owners`: `owner_id` PK, `user_id` UUID FK(user_accounts) UQ NOT NULL, `national_id` VARCHAR(30) UQ NOT NULL, `sub_city` VARCHAR(60), `woreda` VARCHAR(30), `address` VARCHAR(200). Index: `uq_owner_national_id`.
3. `vehicles`: `vehicle_id` PK, `owner_id` UUID FK(vehicle_owners) NOT NULL, `plate_number` VARCHAR(20) UQ NOT NULL, `plate_code` VARCHAR(10) NOT NULL, `chassis_number` VARCHAR(40) UQ NOT NULL, `engine_number` VARCHAR(40), `make` VARCHAR(60), `model` VARCHAR(60), `manufacture_year` SMALLINT, `vehicle_type` VARCHAR(30), `qr_token` VARCHAR(64) UQ NOT NULL, `bolo_status` VARCHAR(20) DEFAULT 'NONE' CHECK IN ('VALID','EXPIRING_SOON','EXPIRED','NONE'). Indexes: `idx_vehicles_plate`, `idx_vehicles_qr`.
4. `bolo_centers`: `center_id` PK, `center_name` VARCHAR(120) NOT NULL, `accreditation_code` VARCHAR(30) UQ NOT NULL, `sub_city` VARCHAR(60), `address` VARCHAR(200), `phone_number` VARCHAR(20), `status` VARCHAR(15) DEFAULT 'Active' CHECK IN ('Active','Suspended'). Index: `uq_center_accredit_code`.
5. `bolo_inspections`: `inspection_id` PK, `vehicle_id` UUID FK(vehicles) NOT NULL, `center_id` UUID FK(bolo_centers) NOT NULL, `inspector_user_id` UUID FK(user_accounts) NOT NULL, `approved_by_admin` UUID FK(user_accounts) NULL, `inspection_date` DATE NOT NULL DEFAULT CURRENT_DATE, `brake_pass` BOOLEAN NOT NULL, `lights_pass` BOOLEAN NOT NULL, `susp_pass` BOOLEAN NOT NULL, `align_pass` BOOLEAN NOT NULL, `emiss_pass` BOOLEAN NOT NULL, `chassis_pass` BOOLEAN NOT NULL, `overall_result` VARCHAR(10) NOT NULL CHECK IN ('PASS','FAIL'), `clearance_receipt_ref` VARCHAR(50), `approval_status` VARCHAR(15) NOT NULL DEFAULT 'PENDING' CHECK IN ('PENDING','APPROVED','HOLD','REJECTED'), `certificate_number` VARCHAR(40) UQ, `issued_date` DATE, `expiry_date` DATE CHECK (expiry_date IS NULL OR expiry_date > issued_date), `notes` TEXT, `created_at` TIMESTAMPTZ DEFAULT NOW(). Index: `idx_bolo_veh_exp (vehicle_id, expiry_date DESC)`.
6. `expiry_alerts`: `alert_id` PK, `owner_id` UUID FK(vehicle_owners) NOT NULL, `vehicle_id` UUID FK(vehicles) NOT NULL, `inspection_id` UUID FK(bolo_inspections) NOT NULL, `alert_window` VARCHAR(15) CHECK IN ('30d','15d','7d','Exp','Issued'), `message_en` TEXT NOT NULL, `message_am` TEXT NOT NULL, `sent_at` TIMESTAMPTZ DEFAULT NOW(), `is_read` BOOLEAN DEFAULT FALSE. Index: `idx_alerts_owner_unread (owner_id, is_read)`.
7. **Database View (`v_vehicle_bolo_status`):** Dynamically computes `days_remaining = (expiry_date - CURRENT_DATE)` from the latest `APPROVED` inspection per vehicle so status never goes stale.

## 5. Core Business Logic (Decision Trees A & B)
### Tree A — Digital Bolo Submission & Issuance (FR-03, FR-04, FR-05)
- **On Center Submission:** If ANY of the 6 booleans (`brake_pass`, `lights_pass`, `susp_pass`, `align_pass`, `emiss_pass`, `chassis_pass`) is `FALSE` → force `overall_result = 'FAIL'` and `approval_status = 'REJECTED'` (block issuance; save repair notes). If all 6 are `TRUE` → `overall_result = 'PASS'`, `approval_status = 'PENDING'`.
- **On Bureau Review:**
  - If `overall_result = 'FAIL'` → block approval (`400 Bad Request`).
  - If `(CURRENT_DATE - inspection_date) > 20` → auto-reject (`approval_status = 'REJECTED'`, reason: "Test report expired (>20 days)").
  - If `clearance_receipt_ref` is missing/empty → set `approval_status = 'HOLD'` (Pending clearances/fees).
  - If valid + within 20 days + `clearance_receipt_ref` provided → set `approval_status = 'APPROVED'`, `approved_by_admin`, generate unique `certificate_number` (e.g., `BOLO-2026-XXXXXX`), `issued_date = CURRENT_DATE`, `expiry_date = CURRENT_DATE + INTERVAL '1 year'`, update `vehicles.bolo_status = 'VALID'`, and insert an `'Issued'` alert in `expiry_alerts` (EN + AM).

### Tree B — Universal Roadside Bolo Verification (FR-08, NFR-01, NFR-02)
Lookup by `plate_number` (case-insensitive) OR `qr_token`. Return in <2s:
- **GREEN (`VALID`):** Latest approved Bolo exists AND `days_remaining > 30`. Show Cert #, Station, Expiry Date, Days Left.
- **AMBER (`EXPIRING_SOON`):** Latest approved Bolo exists AND `0 <= days_remaining <= 30`. Show Days Left + remind driver.
- **RED (`EXPIRED`):** Latest approved Bolo exists AND `days_remaining < 0`. Show Days Overdue + note to use existing TMA/paper protocol.
- **RED (`NO_RECORD`):** No approved Bolo found. Warn: "Possible fake sticker; apply standard enforcement."

### Expiry Alerts & Audit Reports (FR-07, FR-09)
- Scan approved Bolos where `days_remaining` is `<=30`, `<=15`, `<=7`, or `<0` and insert bilingual (`message_en`, `message_am`) alerts without duplicating an already-sent window for the same `inspection_id`.
- Compliance report aggregates Active, Expiring Soon (<=30d), and Expired Bolos by `bolo_center` and `sub_city`, with CSV export and print-ready PDF view.

## 6. UI Screens (Section 3.2.1 — High-Contrast, Mobile-First, Bilingual EN | አማ)
Global top bar with language toggle (`EN | አማ`) and role navigation.
1. **Form 1 — Officer Bolo Lookup (`/officer`):** Plate search + camera QR scanner (`html5-qrcode`) + giant daylight-readable Green/Amber/Red status card. Read-only.
2. **Form 2 — Bolo Test Submission (`/center`):** Plate lookup + 6-point Pass/Fail checklist toggles + notes + "Submit Directly to Transport Bureau" button.
3. **Form 3 — Bureau Approval Queue (`/admin/approvals`):** List of pending passed tests showing days elapsed since inspection (flagging >20 days), `clearance_receipt_ref` input, and Approve / Hold / Reject actions.
4. **Output 1 — Driver Digital Wallet (`/wallet`):** Dark-navy Digital Bolo Card with live scannable QR code (`qrcode.react`), validity countdown, inspection history, and bilingual 30/15/7-day alerts.
5. **Output 2 — Bureau Dashboard & Registry (`/admin`):** Compliance counts by center/sub-city, CSV export, Print/PDF button, "Run Expiry Alert Scan" button, plus simple CRUD tabs for Bolo Centers, Vehicles, and User Accounts (FR-02).

## 7. Defense-Ready Seed Data (`db/seed.sql`)
Password for all demo accounts: `Demo@1234` (stored as BCrypt hash).
- **Users:** `admin@dvlca.gov.et` (Admin), `staff@bolebolo.et` (BoloStaff), `officer@aatma.gov.et` (Officer), `abebe@driver.et` (Owner 1), `tigist@driver.et` (Owner 2).
- **Centers:** `Bole Auto Check #04` (Active), `Yeka Inspection Center #02` (Active).
- **5 Vehicles (covering every Decision Tree branch):**
  1. `AA-2-A12345` (Toyota Corolla 2019, Owner 1) — **GREEN** (Valid, expires in 350 days).
  2. `AA-2-B67890` (Hyundai Tucson 2021, Owner 1) — **AMBER** (Expiring in 12 days).
  3. `AA-3-C11223` (Isuzu NPR 2018, Owner 2) — **RED** (Expired 20 days ago).
  4. `AA-2-D44556` (Suzuki Dzire 2022, Owner 2) — **PENDING** (Passed 6-point test submitted today, within 20-day rule — ready for live approval).
  5. `AA-1-E99887` (Toyota Vitz 2017, Owner 2) — **EXPIRED TEST (>20 DAYS)** (Passed 6-point test submitted 25 days ago — proves 20-day rejection rule live).