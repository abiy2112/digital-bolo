-- Integrated Digital Bolo & Roadside Compliance Verification System
-- PostgreSQL 16 Schema (3NF — Exact SDS Match)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User Accounts (Custom Auth — NO Supabase auth.users)
CREATE TABLE IF NOT EXISTS user_accounts (
    user_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name      VARCHAR(120) NOT NULL,
    phone_number   VARCHAR(20) NOT NULL,
    email          VARCHAR(120) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    role           VARCHAR(15) NOT NULL CHECK (role IN ('Admin', 'BoloStaff', 'Officer', 'Owner')),
    preferred_lang CHAR(2) NOT NULL DEFAULT 'EN' CHECK (preferred_lang IN ('EN', 'AM')),
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_email UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_users_role ON user_accounts (role);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_phone ON user_accounts (phone_number);

-- 2. Vehicle Owners
CREATE TABLE IF NOT EXISTS vehicle_owners (
    owner_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL UNIQUE REFERENCES user_accounts (user_id)
                    ON DELETE RESTRICT ON UPDATE CASCADE,
    national_id VARCHAR(30) NOT NULL,
    sub_city    VARCHAR(60),
    woreda      VARCHAR(30),
    address     VARCHAR(200)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_owner_national_id ON vehicle_owners (national_id);

-- 3. Vehicles
CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id         UUID NOT NULL REFERENCES vehicle_owners (owner_id)
                         ON DELETE RESTRICT ON UPDATE CASCADE,
    plate_number     VARCHAR(20) UNIQUE NOT NULL,
    plate_code       VARCHAR(10) NOT NULL,
    chassis_number   VARCHAR(40) UNIQUE NOT NULL,
    engine_number    VARCHAR(40),
    make             VARCHAR(60),
    model            VARCHAR(60),
    manufacture_year SMALLINT,
    vehicle_type     VARCHAR(30),
    qr_token         VARCHAR(64) UNIQUE NOT NULL,
    bolo_status      VARCHAR(20) NOT NULL DEFAULT 'NONE'
                         CHECK (bolo_status IN ('VALID', 'EXPIRING_SOON', 'EXPIRED', 'NONE'))
);

CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON vehicles (plate_number);
CREATE INDEX IF NOT EXISTS idx_vehicles_qr ON vehicles (qr_token);

-- 4. Accredited Private Bolo Centers
CREATE TABLE IF NOT EXISTS bolo_centers (
    center_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    center_name        VARCHAR(120) NOT NULL,
    accreditation_code VARCHAR(30) NOT NULL,
    sub_city           VARCHAR(60),
    address            VARCHAR(200),
    phone_number       VARCHAR(20),
    status             VARCHAR(15) NOT NULL DEFAULT 'Active'
                           CHECK (status IN ('Active', 'Suspended'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_center_accredit_code ON bolo_centers (accreditation_code);

-- 5. Bolo Inspections & Certificates
CREATE TABLE IF NOT EXISTS bolo_inspections (
    inspection_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id            UUID NOT NULL REFERENCES vehicles (vehicle_id)
                              ON DELETE RESTRICT ON UPDATE CASCADE,
    center_id             UUID NOT NULL REFERENCES bolo_centers (center_id)
                              ON DELETE RESTRICT ON UPDATE CASCADE,
    inspector_user_id     UUID NOT NULL REFERENCES user_accounts (user_id)
                              ON DELETE RESTRICT ON UPDATE CASCADE,
    approved_by_admin     UUID NULL REFERENCES user_accounts (user_id)
                              ON DELETE RESTRICT ON UPDATE CASCADE,
    inspection_date       DATE NOT NULL DEFAULT CURRENT_DATE,
    brake_pass            BOOLEAN NOT NULL,
    lights_pass           BOOLEAN NOT NULL,
    susp_pass             BOOLEAN NOT NULL,
    align_pass            BOOLEAN NOT NULL,
    emiss_pass            BOOLEAN NOT NULL,
    chassis_pass          BOOLEAN NOT NULL,
    overall_result        VARCHAR(10) NOT NULL CHECK (overall_result IN ('PASS', 'FAIL')),
    clearance_receipt_ref VARCHAR(50),
    approval_status       VARCHAR(15) NOT NULL DEFAULT 'PENDING'
                              CHECK (approval_status IN ('PENDING', 'APPROVED', 'HOLD', 'REJECTED')),
    certificate_number    VARCHAR(40) UNIQUE,
    issued_date           DATE,
    expiry_date           DATE CHECK (expiry_date IS NULL OR expiry_date > issued_date),
    notes                 TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bolo_veh_exp ON bolo_inspections (vehicle_id, expiry_date DESC);

-- 6. Bilingual Expiry Alerts (EN & AM)
CREATE TABLE IF NOT EXISTS expiry_alerts (
    alert_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id      UUID NOT NULL REFERENCES vehicle_owners (owner_id)
                      ON DELETE CASCADE ON UPDATE CASCADE,
    vehicle_id    UUID NOT NULL REFERENCES vehicles (vehicle_id)
                      ON DELETE CASCADE ON UPDATE CASCADE,
    inspection_id UUID NOT NULL REFERENCES bolo_inspections (inspection_id)
                      ON DELETE CASCADE ON UPDATE CASCADE,
    alert_window  VARCHAR(15) NOT NULL CHECK (alert_window IN ('30d', '15d', '7d', 'Exp', 'Issued')),
    message_en    TEXT NOT NULL,
    message_am    TEXT NOT NULL,
    sent_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_read       BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_alerts_owner_unread ON expiry_alerts (owner_id, is_read);

-- 7. Dynamic Bolo Status View
CREATE OR REPLACE VIEW v_vehicle_bolo_status AS
SELECT
    v.vehicle_id,
    v.owner_id,
    v.plate_number,
    v.plate_code,
    v.chassis_number,
    v.engine_number,
    v.make,
    v.model,
    v.manufacture_year,
    v.vehicle_type,
    v.qr_token,
    latest.inspection_id,
    latest.center_id,
    bc.center_name,
    bc.sub_city AS center_sub_city,
    latest.inspection_date,
    latest.certificate_number,
    latest.issued_date,
    latest.expiry_date,
    (latest.expiry_date - CURRENT_DATE)::INTEGER AS days_remaining,
    CASE
        WHEN latest.inspection_id IS NULL THEN 'NONE'
        WHEN (latest.expiry_date - CURRENT_DATE) > 30 THEN 'VALID'
        WHEN (latest.expiry_date - CURRENT_DATE) >= 0 THEN 'EXPIRING_SOON'
        ELSE 'EXPIRED'
    END AS computed_bolo_status
FROM vehicles v
LEFT JOIN LATERAL (
    SELECT bi.*
    FROM bolo_inspections bi
    WHERE bi.vehicle_id = v.vehicle_id
      AND bi.approval_status = 'APPROVED'
    ORDER BY bi.expiry_date DESC NULLS LAST, bi.created_at DESC
    LIMIT 1
) latest ON TRUE
LEFT JOIN bolo_centers bc ON bc.center_id = latest.center_id;
