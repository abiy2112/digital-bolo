# Integrated Digital Bolo & Roadside Compliance Verification System

A full-stack Next.js (App Router, TypeScript, Tailwind CSS) and PostgreSQL 16 (Supabase) application for annual vehicle technical inspection (Bolo) certification and roadside compliance verification in Addis Ababa, Ethiopia (DVLCA / Transport Bureau & AATMA).

## Tech Stack

- **Framework:** Next.js (App Router, React, TypeScript, Tailwind CSS)
- **Database:** PostgreSQL 16 (hosted on Supabase) accessed via `pg` (`node-postgres`) connection pool and parameterized SQL queries
- **Authentication:** Custom role-scoped JWT authentication (`jose` in HTTP-only cookies) + `bcryptjs` password hashing strictly against `user_accounts` (no Supabase Auth)
- **Icons:** `lucide-react`

## Prerequisites

- Node.js 20+ and npm
- A Supabase PostgreSQL 16 database (or local PostgreSQL 16 instance)

## Setup Instructions

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env.local` and fill in your PostgreSQL connection string and a strong `JWT_SECRET` (minimum 32 characters):

   ```bash
   cp .env.example .env.local
   ```

3. **Initialize the database schema and seed data:**

   Run `db/schema.sql` followed by `db/seed.sql` in the Supabase SQL Editor (or via `psql`):

   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   psql "$DATABASE_URL" -f db/seed.sql
   ```

4. **Start the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Unauthenticated requests redirect to `/login`; signing in redirects each user to their role home (`/admin`, `/center`, `/officer`, or `/wallet`).

## Demo Credentials

All seeded demo accounts use the password **`Demo@1234`**:

| Role | Email | Redirect Home |
| :--- | :--- | :--- |
| `Admin` (DVLCA / Transport Bureau) | `admin@dvlca.gov.et` | `/admin` |
| `BoloStaff` (Bole Auto Check #04) | `staff@bolebolo.et` | `/center` |
| `Officer` (AATMA Traffic Police) | `officer@aatma.gov.et` | `/officer` |
| `Owner` (Driver 1 — Abebe Kebede) | `abebe@driver.et` | `/wallet` |
| `Owner` (Driver 2 — Tigist Alemu) | `tigist@driver.et` | `/wallet` |

## Seeded Test Vehicles (Decision Tree Coverage)

| Plate Number | Vehicle | Owner | Status / Scenario |
| :--- | :--- | :--- | :--- |
| `AA-2-A12345` | Toyota Corolla (2019) | Owner 1 | **GREEN (`VALID`)** — Expires in 350 days |
| `AA-2-B67890` | Hyundai Tucson (2021) | Owner 1 | **AMBER (`EXPIRING_SOON`)** — Expires in 12 days |
| `AA-3-C11223` | Isuzu NPR (2018) | Owner 2 | **RED (`EXPIRED`)** — Expired 20 days ago |
| `AA-2-D44556` | Suzuki Dzire (2022) | Owner 2 | **PENDING** — Passed 6-point test submitted today (within 20-day rule) |
| `AA-1-E99887` | Toyota Vitz (2017) | Owner 2 | **EXPIRED TEST (>20 DAYS)** — Passed 6-point test submitted 25 days ago |

## Changes from Initial Proposal & SDS

1. **Backend Stack Adaptation:** Changed backend from Java to Next.js (TypeScript) API Routes to fit the 1-semester timeline and 0-Birr free cloud hosting constraint, while preserving 100% of the React frontend, PostgreSQL 16 3NF schema, parameterized queries, BCrypt hashing, and JWT security design.
2. **Database Hosting:** Deployed PostgreSQL 16 on Supabase (free tier) for shared team access and automated backups.
3. **Scope Refinement:** Removed digital ticketing, driver's license checks, and insurance lookups after stakeholder interviews confirmed AATMA already operates a tablet enforcement system for those tasks.
4. **Demo Enhancement:** Added a manual "Run Expiry Alert Scan" button in the Admin dashboard to demonstrate 30/15/7-day bilingual alerts live during thesis defense.
