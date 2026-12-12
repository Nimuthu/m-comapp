-- =====================================================================
-- Hercey mobile shop: PostgreSQL schema
-- Database: hhdp_mcom_db   (create it first with db.sql)
--
-- Run while connected to hhdp_mcom_db:
--   psql -U postgres -d hhdp_mcom_db -f schema.sql
--
-- Matches the Hibernate entities in BE/src/main/java/com/hercey/entity.
-- The backend runs with hibernate.hbm2ddl.auto=validate, so it refuses to
-- start if a table or column here is missing or has the wrong type.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- Lookup tables
-- ---------------------------------------------------------------------

-- Shared status values (PENDING, VERIFIED, APPROVED, ...) used by users, sellers, stock and orders.
CREATE TABLE status (
    id    SERIAL       PRIMARY KEY,
    value VARCHAR(45)  NOT NULL,
    CONSTRAINT uq_status_value UNIQUE (value)
);

CREATE TABLE city (
    id   SERIAL       PRIMARY KEY,
    name VARCHAR(50)  NOT NULL
);

CREATE TABLE category (
    id   SERIAL        PRIMARY KEY,
    name VARCHAR(255)  NOT NULL,
    icon VARCHAR(255)                       -- web path of the icon, e.g. assets/images/category/tea.png
);

CREATE TABLE delivery_types (
    id    SERIAL            PRIMARY KEY,
    name  VARCHAR(50)       NOT NULL,        -- 'Within City' or 'Out of City' (names used by the code)
    price DOUBLE PRECISION  NOT NULL
);

CREATE TABLE discount (
    id          SERIAL            PRIMARY KEY,
    coupon_code VARCHAR(45)       NOT NULL,
    value       DOUBLE PRECISION  NOT NULL,
    started_at  TIMESTAMP(6)      NOT NULL,
    expiered_at TIMESTAMP(6)      NOT NULL   -- (spelling kept from the original Hercey schema)
);

-- ---------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------

CREATE TABLE users (
    id                    SERIAL        PRIMARY KEY,
    first_name            VARCHAR(255)  NOT NULL,
    last_name             VARCHAR(255)  NOT NULL,
    mobile                VARCHAR(10)   NOT NULL,
    email                 VARCHAR(255)  NOT NULL,          -- stored lower-case
    password              VARCHAR(255)  NOT NULL,          -- BCrypt hash, never plain text
    verification_code     VARCHAR(255)  NOT NULL,          -- BCrypt hash of the 6-digit email code ('' once verified)
    reset_code_hash       VARCHAR(60),                     -- BCrypt hash of the 6-digit password-reset code
    reset_code_expires_at TIMESTAMP(6),
    reset_attempts        INTEGER       NOT NULL DEFAULT 0,
    status_id             INTEGER       NOT NULL,          -- PENDING until the email is verified
    created_at            TIMESTAMP(6)  NOT NULL,
    updated_at            TIMESTAMP(6)  NOT NULL,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT fk_users_status FOREIGN KEY (status_id) REFERENCES status (id)
);

-- Login tokens for the mobile app ("Remember me"). Only a SHA-256 hash of each token is stored.
CREATE TABLE auth_tokens (
    id          BIGSERIAL     PRIMARY KEY,
    user_id     INTEGER       NOT NULL,
    token_hash  VARCHAR(64)   NOT NULL,
    remember_me BOOLEAN       NOT NULL,
    expires_at  TIMESTAMP(6)  NOT NULL,
    created_at  TIMESTAMP(6)  NOT NULL,
    CONSTRAINT uq_auth_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_auth_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX idx_auth_tokens_user ON auth_tokens (user_id);

CREATE TABLE admin (
    id         SERIAL        PRIMARY KEY,
    first_name VARCHAR(255)  NOT NULL,
    last_name  VARCHAR(255)  NOT NULL,
    email      VARCHAR(255)  NOT NULL,
    password   VARCHAR(255)  NOT NULL,      -- BCrypt hash
    mobile     VARCHAR(10)   NOT NULL,
    status_id  INTEGER       NOT NULL,
    created_at TIMESTAMP(6)  NOT NULL,
    updated_at TIMESTAMP(6)  NOT NULL,
    CONSTRAINT uq_admin_email UNIQUE (email),
    CONSTRAINT fk_admin_status FOREIGN KEY (status_id) REFERENCES status (id)
);

CREATE TABLE address (
    id          SERIAL       PRIMARY KEY,
    line_one    VARCHAR(45)  NOT NULL,
    line_two    VARCHAR(45),
    postal_code VARCHAR(10),
    is_primary  BOOLEAN      NOT NULL,
    city_id     INTEGER,
    user_id     INTEGER,
    CONSTRAINT fk_address_city FOREIGN KEY (city_id) REFERENCES city (id),
    CONSTRAINT fk_address_user FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE TABLE seller (
    id             SERIAL        PRIMARY KEY,
    company_name   VARCHAR(200)  NOT NULL,
    company_mobile VARCHAR(10)   NOT NULL,
    company_email  VARCHAR(100)  NOT NULL,
    status_id      INTEGER,                  -- PENDING until an admin approves the application
    user_id        INTEGER,
    address_id     INTEGER,
    created_at     TIMESTAMP(6)  NOT NULL,
    updated_at     TIMESTAMP(6)  NOT NULL,
    CONSTRAINT fk_seller_status  FOREIGN KEY (status_id)  REFERENCES status (id),
    CONSTRAINT fk_seller_user    FOREIGN KEY (user_id)    REFERENCES users (id),
    CONSTRAINT fk_seller_address FOREIGN KEY (address_id) REFERENCES address (id)
);

-- ---------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------

CREATE TABLE product (
    id          SERIAL            PRIMARY KEY,
    title       VARCHAR(200)      NOT NULL,
    description TEXT              NOT NULL,
    weight      DOUBLE PRECISION  NOT NULL,
    length      DOUBLE PRECISION  NOT NULL,
    width       DOUBLE PRECISION  NOT NULL,
    height      DOUBLE PRECISION  NOT NULL,
    category_id INTEGER,
    seller_id   INTEGER,
    created_at  TIMESTAMP(6)      NOT NULL,
    updated_at  TIMESTAMP(6)      NOT NULL,
    CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES category (id),
    CONSTRAINT fk_product_seller   FOREIGN KEY (seller_id)   REFERENCES seller (id)
);

-- Image paths of a product, e.g. assets/images/productimages/<file>.jpg
CREATE TABLE product_images (
    pr_id  INTEGER       NOT NULL,
    images VARCHAR(255),
    CONSTRAINT fk_product_images_product FOREIGN KEY (pr_id) REFERENCES product (id)
);

-- Sellable batch of a product: price, quantity, dates. Status PENDING until an admin approves it.
CREATE TABLE stock (
    id                SERIAL            PRIMARY KEY,
    product_id        INTEGER,
    price             DOUBLE PRECISION  NOT NULL,
    quantity          INTEGER           NOT NULL,
    manufactured_date DATE,
    expiry_date       DATE,
    discount_id       INTEGER,
    status_id         INTEGER,
    created_at        TIMESTAMP(6)      NOT NULL,
    updated_at        TIMESTAMP(6)      NOT NULL,
    CONSTRAINT fk_stock_product  FOREIGN KEY (product_id)  REFERENCES product (id),
    CONSTRAINT fk_stock_discount FOREIGN KEY (discount_id) REFERENCES discount (id),
    CONSTRAINT fk_stock_status   FOREIGN KEY (status_id)   REFERENCES status (id)
);

-- ---------------------------------------------------------------------
-- Shopping
-- ---------------------------------------------------------------------

CREATE TABLE cart (
    id       SERIAL   PRIMARY KEY,
    qty      INTEGER  NOT NULL,
    user_id  INTEGER,
    stock_id INTEGER,
    CONSTRAINT fk_cart_user  FOREIGN KEY (user_id)  REFERENCES users (id),
    CONSTRAINT fk_cart_stock FOREIGN KEY (stock_id) REFERENCES stock (id)
);

-- delivery_address, delivery_fee and order_items.unit_price are copied in when the order is
-- placed, so an old order still shows what was paid even after prices or addresses change.
CREATE TABLE orders (
    id                SERIAL            PRIMARY KEY,
    users_id          INTEGER,
    delivery_types_id INTEGER,
    status_id         INTEGER,
    delivery_address  VARCHAR(255),
    delivery_fee      DOUBLE PRECISION,
    payment_method    VARCHAR(30),
    created_at        TIMESTAMP(6)      NOT NULL,
    updated_at        TIMESTAMP(6)      NOT NULL,
    CONSTRAINT fk_orders_user          FOREIGN KEY (users_id)          REFERENCES users (id),
    CONSTRAINT fk_orders_delivery_type FOREIGN KEY (delivery_types_id) REFERENCES delivery_types (id),
    CONSTRAINT fk_orders_status        FOREIGN KEY (status_id)         REFERENCES status (id)
);

CREATE TABLE order_items (
    id         SERIAL            PRIMARY KEY,
    orders_id  INTEGER           NOT NULL,
    stocks_id  INTEGER           NOT NULL,
    seller_id  INTEGER,
    status_id  INTEGER,
    quantity   INTEGER           NOT NULL,
    unit_price DOUBLE PRECISION,
    rating     INTEGER           NOT NULL,
    CONSTRAINT fk_order_items_order  FOREIGN KEY (orders_id) REFERENCES orders (id),
    CONSTRAINT fk_order_items_stock  FOREIGN KEY (stocks_id) REFERENCES stock (id),
    CONSTRAINT fk_order_items_seller FOREIGN KEY (seller_id) REFERENCES seller (id),
    CONSTRAINT fk_order_items_status FOREIGN KEY (status_id) REFERENCES status (id)
);

COMMIT;
