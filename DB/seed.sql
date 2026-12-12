-- =====================================================================
-- Hercey mobile shop: starting data
-- Run after schema.sql, while connected to hhdp_mcom_db:
--   psql -U postgres -d hhdp_mcom_db -f seed.sql
--
-- Safe to run more than once (rows that already exist are skipped).
-- =====================================================================

BEGIN;

-- Status values used by the code (Status.Type enum in the backend).
INSERT INTO status (value) VALUES
    ('ACTIVE'), ('DEACTIVATE'), ('PENDING'), ('INACTIVE'), ('BLOCKED'),
    ('DELIVERED'), ('PACKING'), ('APPROVED'), ('REJECTED'), ('CANCELLED'),
    ('VERIFIED'), ('RECEIVED'), ('COMPLETED')
ON CONFLICT (value) DO NOTHING;

-- Delivery charges (LKR) added at checkout per item, depending on whether the
-- seller is in the same city as the customer. Names must match exactly.
INSERT INTO delivery_types (name, price)
SELECT v.name, v.price
FROM (VALUES ('Within City', 250.0), ('Out of City', 450.0)) AS v(name, price)
WHERE NOT EXISTS (SELECT 1 FROM delivery_types d WHERE d.name = v.name);

-- "No discount" row: every new stock batch is linked to it.
INSERT INTO discount (coupon_code, value, started_at, expiered_at)
SELECT 'DEFAULT', 0, NOW(), TIMESTAMP '2099-12-31 23:59:59'
WHERE NOT EXISTS (SELECT 1 FROM discount WHERE coupon_code = 'DEFAULT');

-- Product categories. The names are matched (lower-case) by the backend to pick icons.
INSERT INTO category (name, icon)
SELECT v.name, v.icon
FROM (VALUES
    ('Tea',     'assets/images/category/tea.png'),
    ('Herbal',  'assets/images/category/herbal.png'),
    ('Drugs',   'assets/images/category/drugs.png'),
    ('Perfume', 'assets/images/category/perfume.png'),
    ('Remedy',  'assets/images/category/remedy.png'),
    ('Beauty',  'assets/images/category/cosmetics.png')
) AS v(name, icon)
WHERE NOT EXISTS (SELECT 1 FROM category c WHERE LOWER(c.name) = LOWER(v.name));

-- Cities: Sri Lanka's district capitals plus the Colombo suburbs.
INSERT INTO city (name)
SELECT v.name
FROM (VALUES
    ('Colombo'), ('Dehiwala-Mount Lavinia'), ('Moratuwa'), ('Sri Jayawardenepura Kotte'), ('Negombo'),
    ('Gampaha'), ('Kalutara'), ('Kandy'), ('Matale'), ('Nuwara Eliya'),
    ('Galle'), ('Matara'), ('Hambantota'), ('Jaffna'), ('Kilinochchi'),
    ('Mannar'), ('Vavuniya'), ('Mullaitivu'), ('Batticaloa'), ('Ampara'),
    ('Trincomalee'), ('Kurunegala'), ('Puttalam'), ('Anuradhapura'), ('Polonnaruwa'),
    ('Badulla'), ('Monaragala'), ('Ratnapura'), ('Kegalle')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM city c WHERE c.name = v.name);

-- Default admin for the admin API (POST /api/admin/login).
--   email:    admin@hercey.com
--   password: Admin@123   <- stored below as a BCrypt hash; change it after the first login.
INSERT INTO admin (first_name, last_name, email, password, mobile, status_id, created_at, updated_at)
SELECT 'System', 'Admin', 'admin@hercey.com',
       '$2a$12$1Vr61FICTHr6krFYE/m2huLF14j7jdainRrDPk3ESldrXQ1HGWbb2',
       '0771234567', s.id, NOW(), NOW()
FROM status s
WHERE s.value = 'ACTIVE'
  AND NOT EXISTS (SELECT 1 FROM admin WHERE email = 'admin@hercey.com');

COMMIT;
