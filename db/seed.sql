-- Integrated Digital Bolo & Roadside Compliance Verification System
-- Idempotent Defense-Ready Seed Data (db/seed.sql)
-- Demo password for all accounts: Demo@1234

-- 1. Demo User Accounts (5 roles)
INSERT INTO user_accounts (
    user_id, full_name, phone_number, email, password_hash, role, preferred_lang, is_active
) VALUES
(
    '10000000-0000-4000-8000-000000000001',
    'Dawit Bekele',
    '+251911000001',
    'admin@dvlca.gov.et',
    '$2b$10$6t6Q2kkFyGEPyIXvTM7hquOEBCs9oYmig4ABEtbtFWlwQ9uwVcJ2K',
    'Admin',
    'EN',
    TRUE
),
(
    '10000000-0000-4000-8000-000000000002',
    'Selamawit Tadesse',
    '+251911000002',
    'staff@bolebolo.et',
    '$2b$10$6t6Q2kkFyGEPyIXvTM7hquOEBCs9oYmig4ABEtbtFWlwQ9uwVcJ2K',
    'BoloStaff',
    'EN',
    TRUE
),
(
    '10000000-0000-4000-8000-000000000003',
    'Inspector Girma Tesfaye',
    '+251911000003',
    'officer@aatma.gov.et',
    '$2b$10$6t6Q2kkFyGEPyIXvTM7hquOEBCs9oYmig4ABEtbtFWlwQ9uwVcJ2K',
    'Officer',
    'EN',
    TRUE
),
(
    '10000000-0000-4000-8000-000000000004',
    'Abebe Kebede',
    '+251911000004',
    'abebe@driver.et',
    '$2b$10$6t6Q2kkFyGEPyIXvTM7hquOEBCs9oYmig4ABEtbtFWlwQ9uwVcJ2K',
    'Owner',
    'EN',
    TRUE
),
(
    '10000000-0000-4000-8000-000000000005',
    'Tigist Alemu',
    '+251911000005',
    'tigist@driver.et',
    '$2b$10$6t6Q2kkFyGEPyIXvTM7hquOEBCs9oYmig4ABEtbtFWlwQ9uwVcJ2K',
    'Owner',
    'AM',
    TRUE
)
ON CONFLICT (user_id) DO NOTHING;

-- 2. Accredited Bolo Centers (2 centers)
INSERT INTO bolo_centers (
    center_id, center_name, accreditation_code, sub_city, address, phone_number, status
) VALUES
(
    '20000000-0000-4000-8000-000000000001',
    'Bole Auto Check #04',
    'DVLCA-BC-004',
    'Bole',
    'Bole Medhanialem, Road 14, Addis Ababa',
    '+251116610004',
    'Active'
),
(
    '20000000-0000-4000-8000-000000000002',
    'Yeka Inspection Center #02',
    'DVLCA-BC-002',
    'Yeka',
    'Megenagna Ring Road, Addis Ababa',
    '+251116460002',
    'Active'
)
ON CONFLICT (center_id) DO NOTHING;

-- 3. Vehicle Owners (2 owners)
INSERT INTO vehicle_owners (
    owner_id, user_id, national_id, sub_city, woreda, address
) VALUES
(
    '30000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000004',
    'ETH-AA-10045892',
    'Bole',
    '03',
    'Bole Bulbula, House 214'
),
(
    '30000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000005',
    'ETH-AA-20098411',
    'Yeka',
    '08',
    'Signal Area, House 89'
)
ON CONFLICT (owner_id) DO NOTHING;

-- 4. Test Vehicles (5 vehicles covering every Decision Tree branch)
INSERT INTO vehicles (
    vehicle_id, owner_id, plate_number, plate_code, chassis_number, engine_number,
    make, model, manufacture_year, vehicle_type, qr_token, bolo_status
) VALUES
(
    '40000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'AA-2-A12345',
    '2',
    'JTDBR32E900123451',
    '1NZ-FE-881234',
    'Toyota',
    'Corolla',
    2019,
    'Sedan',
    'BOLO-QR-AA2A12345-GREEN',
    'VALID'
),
(
    '40000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000001',
    'AA-2-B67890',
    '2',
    'KMHJ3814BMU678902',
    'G4NA-445678',
    'Hyundai',
    'Tucson',
    2021,
    'SUV',
    'BOLO-QR-AA2B67890-AMBER',
    'EXPIRING_SOON'
),
(
    '40000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000002',
    'AA-3-C11223',
    '3',
    'JAANPR75LJ7112233',
    '4HK1-991122',
    'Isuzu',
    'NPR',
    2018,
    'Commercial Truck',
    'BOLO-QR-AA3C11223-RED',
    'EXPIRED'
),
(
    '40000000-0000-4000-8000-000000000004',
    '30000000-0000-4000-8000-000000000002',
    'AA-2-D44556',
    '2',
    'MA3ZF62S000445564',
    'K12M-774455',
    'Suzuki',
    'Dzire',
    2022,
    'Sedan',
    'BOLO-QR-AA2D44556-PENDING',
    'NONE'
),
(
    '40000000-0000-4000-8000-000000000005',
    '30000000-0000-4000-8000-000000000002',
    'AA-1-E99887',
    '1',
    'JTDKN3DU000998875',
    '1KR-FE-339988',
    'Toyota',
    'Vitz',
    2017,
    'Hatchback',
    'BOLO-QR-AA1E99887-EXPTEST',
    'NONE'
)
ON CONFLICT (vehicle_id) DO NOTHING;

-- 5. Bolo Inspections (covering GREEN, AMBER, RED, PENDING <=20d, and PENDING >20d)
INSERT INTO bolo_inspections (
    inspection_id, vehicle_id, center_id, inspector_user_id, approved_by_admin,
    inspection_date, brake_pass, lights_pass, susp_pass, align_pass, emiss_pass, chassis_pass,
    overall_result, clearance_receipt_ref, approval_status, certificate_number,
    issued_date, expiry_date, notes
) VALUES
-- Vehicle 1: GREEN (expires in 350 days)
(
    '50000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    CURRENT_DATE - 15,
    TRUE, TRUE, TRUE, TRUE, TRUE, TRUE,
    'PASS',
    'RCP-2026-00101',
    'APPROVED',
    'BOLO-2026-000101',
    CURRENT_DATE - 15,
    CURRENT_DATE + 350,
    'All 6 inspection points passed within standard tolerances.'
),
-- Vehicle 2: AMBER (expires in 12 days)
(
    '50000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    CURRENT_DATE - 353,
    TRUE, TRUE, TRUE, TRUE, TRUE, TRUE,
    'PASS',
    'RCP-2025-00842',
    'APPROVED',
    'BOLO-2025-000842',
    CURRENT_DATE - 353,
    CURRENT_DATE + 12,
    'Passed annual inspection; renewal due soon.'
),
-- Vehicle 3: RED (expired 20 days ago)
(
    '50000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    CURRENT_DATE - 385,
    TRUE, TRUE, TRUE, TRUE, TRUE, TRUE,
    'PASS',
    'RCP-2025-00319',
    'APPROVED',
    'BOLO-2025-000319',
    CURRENT_DATE - 385,
    CURRENT_DATE - 20,
    'Commercial truck annual Bolo; currently expired.'
),
-- Vehicle 4: PENDING (passed today, within 20-day rule — ready for live approval)
(
    '50000000-0000-4000-8000-000000000004',
    '40000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    NULL,
    CURRENT_DATE,
    TRUE, TRUE, TRUE, TRUE, TRUE, TRUE,
    'PASS',
    NULL,
    'PENDING',
    NULL,
    NULL,
    NULL,
    'Submitted today from Bole Auto Check #04; awaiting DVLCA clearance & approval.'
),
-- Vehicle 5: EXPIRED TEST (>20 DAYS) (passed 25 days ago — proves 20-day rejection rule)
(
    '50000000-0000-4000-8000-000000000005',
    '40000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    NULL,
    CURRENT_DATE - 25,
    TRUE, TRUE, TRUE, TRUE, TRUE, TRUE,
    'PASS',
    NULL,
    'PENDING',
    NULL,
    NULL,
    NULL,
    'Inspection report submitted 25 days ago; exceeds 20-day Bureau approval window.'
)
ON CONFLICT (inspection_id) DO NOTHING;

-- 6. Sample Bilingual Expiry Alerts
INSERT INTO expiry_alerts (
    alert_id, owner_id, vehicle_id, inspection_id, alert_window, message_en, message_am, is_read
) VALUES
(
    '60000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000001',
    'Issued',
    'Your Digital Bolo certificate BOLO-2026-000101 for plate AA-2-A12345 has been issued.',
    'ለሰሌዳ ቁጥር AA-2-A12345 የዲጂታል ቦሎ የምስክር ወረቀት BOLO-2026-000101 ተሰጥቷል።',
    TRUE
),
(
    '60000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000002',
    '15d',
    'Reminder: Bolo for plate AA-2-B67890 expires in 12 days. Please renew at an accredited center.',
    'ማሳሰቢያ፡ ለሰሌዳ ቁጥር AA-2-B67890 የቦሎ ፈቃድ በ12 ቀናት ውስጥ ያበቃል። እባክዎ በተፈቀደ የምርመራ ማዕከል ያድሱ።',
    FALSE
),
(
    '60000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000003',
    '50000000-0000-4000-8000-000000000003',
    'Exp',
    'Urgent: Bolo for plate AA-3-C11223 has expired (20 days overdue). Immediate inspection required.',
    'አስቸኳይ፡ ለሰሌዳ ቁጥር AA-3-C11223 የቦሎ ፈቃድ ጊዜው አልፏል (20 ቀናት አልፈዋል)። አፋጣኝ ምርመራ ያስፈልጋል።',
    FALSE
)
ON CONFLICT (alert_id) DO NOTHING;
