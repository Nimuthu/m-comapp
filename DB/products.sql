-- Products copied from the original Hercey web store (7 Ceylon teas, 19 photos).
-- Run after schema.sql and seed.sql:  psql -U postgres -d hhdp_mcom_db -f products.sql
-- Safe to run twice: rows that already exist are skipped.
-- The photo files go in BE/src/main/webapp/assets/images/productimages/.

BEGIN;

-- The shop's own seller account that owns these products.
-- Its password '!' is not a BCrypt hash, so nobody can log in as this user.
INSERT INTO users (first_name, last_name, mobile, email, password, verification_code, status_id, created_at, updated_at)
SELECT 'Hercey', 'Store', '0770000000', 'store@hercey.com', '!', '', (SELECT id FROM status WHERE value = 'ACTIVE'), now(), now()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'store@hercey.com');

INSERT INTO address (line_one, line_two, postal_code, is_primary, city_id, user_id)
SELECT 'No. 10, Galle Road', NULL, '00300', TRUE,
       (SELECT id FROM city WHERE name = 'Colombo'), (SELECT id FROM users WHERE email = 'store@hercey.com')
WHERE NOT EXISTS (SELECT 1 FROM address WHERE user_id = (SELECT id FROM users WHERE email = 'store@hercey.com'));

INSERT INTO seller (company_name, company_mobile, company_email, status_id, user_id, address_id, created_at, updated_at)
SELECT 'Hercey Store', '0112345678', 'store@hercey.com', (SELECT id FROM status WHERE value = 'APPROVED'),
       u.id, (SELECT id FROM address WHERE user_id = u.id LIMIT 1), now(), now()
FROM users u
WHERE u.email = 'store@hercey.com' AND NOT EXISTS (SELECT 1 FROM seller WHERE company_email = 'store@hercey.com');

-- Dilmah Premium Ceylon Single Origin Black Tea
WITH new_product AS (
    INSERT INTO product (title, description, weight, length, width, height, category_id, seller_id, created_at, updated_at)
    SELECT 'Dilmah Premium Ceylon Single Origin Black Tea',
           '<p>This premium single-origin Ceylon tea is expertly balanced for richness, flavor, strength, and aroma, making it the perfect cup for everyday enjoyment. Grown in the central highlands of Sri Lanka, this tea is renowned for its bright character and medium strength. It introduces tea lovers to the romance of real Ceylon tea, offering an authentic, deep amber brew that pairs beautifully with milk or can be enjoyed straight to appreciate its pure profile. </p>',
           500.0, 10.0, 10.0, 10.0,
           (SELECT id FROM category WHERE lower(name) = 'tea'),
           (SELECT id FROM seller WHERE company_email = 'store@hercey.com'), now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM product WHERE title = 'Dilmah Premium Ceylon Single Origin Black Tea')
    RETURNING id
), new_stock AS (
    INSERT INTO stock (product_id, price, quantity, manufactured_date, expiry_date, discount_id, status_id, created_at, updated_at)
    SELECT id, 1540.0, 150, '2026-05-01', '2028-06-28',
           (SELECT id FROM discount WHERE coupon_code = 'DEFAULT'), (SELECT id FROM status WHERE value = 'APPROVED'), now(), now()
    FROM new_product
)
INSERT INTO product_images (pr_id, images)
SELECT new_product.id, photo.url
FROM new_product, (VALUES
        ('assets/images/productimages/9ed1356f-e656-4922-9aee-3d40676ff4b2_photo-1597481499750-3e6b22637e12.jpg'),
        ('assets/images/productimages/e1b3c83c-099d-425b-aa13-6e8192fadb9b_photo-1576092768241-dec231879fc3.jpg'),
        ('assets/images/productimages/88a3fa80-d0d0-4c24-a667-de31423011f8_photo-1563822249548-9a72b6353cd1.jpg')
    ) AS photo (url);

-- Mackwoods Labookellie BOPF Black Tea Canister
WITH new_product AS (
    INSERT INTO product (title, description, weight, length, width, height, category_id, seller_id, created_at, updated_at)
    SELECT 'Mackwoods Labookellie BOPF Black Tea Canister',
           '<p>Sourced from the historic Labookellie estates located over 2000 meters above sea level in Nuwara Eliya, this Broken Orange Pekoe Fannings (BOPF) grade offers an intense, robust flavor profile. It yields a bright, brick-red liquor with a sharp, brisk character that is highly sought after by connoisseurs of fine traditional English breakfast styles. Packaged beautifully in an airtight commemorative tin canister to preserve its distinctive garden-fresh aroma and crispness over long periods.</p>',
           250.0, 10.0, 10.0, 12.0,
           (SELECT id FROM category WHERE lower(name) = 'tea'),
           (SELECT id FROM seller WHERE company_email = 'store@hercey.com'), now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM product WHERE title = 'Mackwoods Labookellie BOPF Black Tea Canister')
    RETURNING id
), new_stock AS (
    INSERT INTO stock (product_id, price, quantity, manufactured_date, expiry_date, discount_id, status_id, created_at, updated_at)
    SELECT id, 5800.0, 84, '2026-03-10', '2028-11-10',
           (SELECT id FROM discount WHERE coupon_code = 'DEFAULT'), (SELECT id FROM status WHERE value = 'APPROVED'), now(), now()
    FROM new_product
)
INSERT INTO product_images (pr_id, images)
SELECT new_product.id, photo.url
FROM new_product, (VALUES
        ('assets/images/productimages/3448f147-0597-42db-863d-2751596f9de9_s-l1200.jpg'),
        ('assets/images/productimages/d25e3de6-95aa-4b92-9cac-915b3e77780e_MACKWOODS.jpg'),
        ('assets/images/productimages/37dd7bd1-caf9-43e2-b7d1-4e09e476499d_ESTATE.webp')
    ) AS photo (url);

-- Zesta Pure Ceylon Premium Tea
WITH new_product AS (
    INSERT INTO product (title, description, weight, length, width, height, category_id, seller_id, created_at, updated_at)
    SELECT 'Zesta Pure Ceylon Premium Tea',
           '<p>Zesta Premium Tea delivers a uniquely satisfying, full-bodied blend that captures the distinct essence of the finest high-grown estates in Sri Lanka. Carefully handpicked and packed within days of harvesting, it preserves the exquisite freshness and high antioxidant content inherent to premium Ceylon leaves. It offers a deeply satisfying color and a rich, bold taste profile that makes it a favorite household standard for morning tea routines across the island.</p>',
           500.0, 10.0, 10.0, 15.0,
           (SELECT id FROM category WHERE lower(name) = 'tea'),
           (SELECT id FROM seller WHERE company_email = 'store@hercey.com'), now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM product WHERE title = 'Zesta Pure Ceylon Premium Tea')
    RETURNING id
), new_stock AS (
    INSERT INTO stock (product_id, price, quantity, manufactured_date, expiry_date, discount_id, status_id, created_at, updated_at)
    SELECT id, 4130.0, 199, '2026-01-07', '2027-07-28',
           (SELECT id FROM discount WHERE coupon_code = 'DEFAULT'), (SELECT id FROM status WHERE value = 'APPROVED'), now(), now()
    FROM new_product
)
INSERT INTO product_images (pr_id, images)
SELECT new_product.id, photo.url
FROM new_product, (VALUES
        ('assets/images/productimages/f17a1660-24c2-4802-b2ad-4f2135827a4e_Zesta-Clasic-English-Breakfast-20-ETB-1_800x800.jpg'),
        ('assets/images/productimages/ffe68dec-6762-424e-bdc4-ff0488b6c695_Zesta-Clasic-English-Breakfast-20-ETB-101.jpg')
    ) AS photo (url);

-- Dilmah Exceptional Elegant Earl Grey
WITH new_product AS (
    INSERT INTO product (title, description, weight, length, width, height, category_id, seller_id, created_at, updated_at)
    SELECT 'Dilmah Exceptional Elegant Earl Grey',
           '<p>This single-region Ceylon leafy Flowery Broken Orange Pekoe (FBOP) grade is fused gracefully with premium bergamot flavor to create a bold, refreshing tea experience. The bright, coppery infusion yields a prominent citrus nose accompanied by a deep, velvety body that sets it far apart from generic industrial blends. Each luxury pyramid mesh bag allows the leaves to unfurl fully, releasing a sophisticated floral note perfect for afternoon parsing or pairing with sweet pastries.</p>',
           500.0, 15.0, 10.0, 10.0,
           (SELECT id FROM category WHERE lower(name) = 'tea'),
           (SELECT id FROM seller WHERE company_email = 'store@hercey.com'), now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM product WHERE title = 'Dilmah Exceptional Elegant Earl Grey')
    RETURNING id
), new_stock AS (
    INSERT INTO stock (product_id, price, quantity, manufactured_date, expiry_date, discount_id, status_id, created_at, updated_at)
    SELECT id, 3850.0, 51, '2026-01-07', '2029-11-07',
           (SELECT id FROM discount WHERE coupon_code = 'DEFAULT'), (SELECT id FROM status WHERE value = 'APPROVED'), now(), now()
    FROM new_product
)
INSERT INTO product_images (pr_id, images)
SELECT new_product.id, photo.url
FROM new_product, (VALUES
        ('assets/images/productimages/70755340-3753-453f-954a-ef500cb7e94d_e2f262a3-4aff-4516-9ccd-c82046a2e8e5_1300x1300.jpg'),
        ('assets/images/productimages/47d19ad7-0e48-4046-bc5a-a7081c89ed28_Tea-range-Dilmah-Exceptional-Range-Elegant-Earl-Grey.jpg'),
        ('assets/images/productimages/3ade7953-7f6e-40f5-bc27-f6947a4d54ff_EXCEPTIONAL-LEAF-100g-EEG-80547-13246-1.png')
    ) AS photo (url);

-- Akbar Royal Gold Big Leaf Tea
WITH new_product AS (
    INSERT INTO product (title, description, weight, length, width, height, category_id, seller_id, created_at, updated_at)
    SELECT 'Akbar Royal Gold Big Leaf Tea',
           '<p>Composed exclusively of large, loosely twisted OPA grade black tea leaves gathered from the low-grown plains of Southern Sri Lanka, this blend offers a mild, sweet liquor. Its light golden color conceals a subtle, complex honey-like finish that is distinctly refreshing when served hot without milk. Perfect for brewing in traditional glass teapots where the graceful expansion of the expansive premium whole leaves can be fully appreciated visually during the steeping process.</p>',
           500.0, 10.0, 10.0, 15.0,
           (SELECT id FROM category WHERE lower(name) = 'tea'),
           (SELECT id FROM seller WHERE company_email = 'store@hercey.com'), now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM product WHERE title = 'Akbar Royal Gold Big Leaf Tea')
    RETURNING id
), new_stock AS (
    INSERT INTO stock (product_id, price, quantity, manufactured_date, expiry_date, discount_id, status_id, created_at, updated_at)
    SELECT id, 2540.0, 95, '2025-05-08', '2028-08-25',
           (SELECT id FROM discount WHERE coupon_code = 'DEFAULT'), (SELECT id FROM status WHERE value = 'APPROVED'), now(), now()
    FROM new_product
)
INSERT INTO product_images (pr_id, images)
SELECT new_product.id, photo.url
FROM new_product, (VALUES
        ('assets/images/productimages/a25e5f4d-5743-49b8-8416-df186d5572dc_1_440132a4-e4bf-4056-b8c2-5a743fd5a7d5_1024x1024.jpg'),
        ('assets/images/productimages/8c51d582-e2f8-4265-ad4c-bde5dd06caab_BIJ114HOF00445.jpg'),
        ('assets/images/productimages/264b2463-5f6c-4362-83ff-4cbe0a16b1c7_akbar-royal-gold-80-g-tea-black-akbar-royal-gold.jpg')
    ) AS photo (url);

-- Jaf Tea Pure Ceylon Spiced Chai
WITH new_product AS (
    INSERT INTO product (title, description, weight, length, width, height, category_id, seller_id, created_at, updated_at)
    SELECT 'Jaf Tea Pure Ceylon Spiced Chai',
           '<blockquote>An exotic and warming blend combining robust low-grown Ceylon black tea with a classic, aromatic medley of traditional Sri Lankan spices like ginger, cardamom, cloves, and cinnamon. It brews into an intensely energetic, spicy cup with a bold body that holds up phenomenally when simmered with warm milk and honey. Each box contains twenty foil-enveloped tea bags designed carefully to lock in the volatile oils and punchy aromas of the natural spices.</blockquote>',
           500.0, 10.0, 10.0, 10.0,
           (SELECT id FROM category WHERE lower(name) = 'tea'),
           (SELECT id FROM seller WHERE company_email = 'store@hercey.com'), now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM product WHERE title = 'Jaf Tea Pure Ceylon Spiced Chai')
    RETURNING id
), new_stock AS (
    INSERT INTO stock (product_id, price, quantity, manufactured_date, expiry_date, discount_id, status_id, created_at, updated_at)
    SELECT id, 630.0, 56, '2025-11-12', '2027-06-28',
           (SELECT id FROM discount WHERE coupon_code = 'DEFAULT'), (SELECT id FROM status WHERE value = 'APPROVED'), now(), now()
    FROM new_product
)
INSERT INTO product_images (pr_id, images)
SELECT new_product.id, photo.url
FROM new_product, (VALUES
        ('assets/images/productimages/ffdea718-a63e-422f-af3c-30a6ae82de9b_3200060401001--1--1620907148.jpeg'),
        ('assets/images/productimages/488d4dba-ee97-4617-9f53-1fe51cf833df_11-Spiced-chai-20envelope-1.jpg'),
        ('assets/images/productimages/0ba29af1-ca62-433c-99ab-bf72b9c8427c_banner-infusions.jpg')
    ) AS photo (url);

-- Dilmah t-Series Ceylon Silver Tips White Tea
WITH new_product AS (
    INSERT INTO product (title, description, weight, length, width, height, category_id, seller_id, created_at, updated_at)
    SELECT 'Dilmah t-Series Ceylon Silver Tips White Tea',
           '<p>An extraordinarily rare, artisanal luxury tea consisting entirely of the handpicked, unopened velvety buds of Camellia sinensis grown in the high-altitude Nuwara Eliya region. The sun-dried buds yield a pale, clear straw-colored liquor with subtle, incredibly sophisticated notes of fresh herbs, white grapes, and delicate meadow wildflowers. Known globally for its profound antioxidant properties and velvet smoothness, this prized harvest represents the peak of elite tea craftsmanship in Sri Lanka.</p>',
           500.0, 10.0, 10.0, 10.0,
           (SELECT id FROM category WHERE lower(name) = 'tea'),
           (SELECT id FROM seller WHERE company_email = 'store@hercey.com'), now(), now()
    WHERE NOT EXISTS (SELECT 1 FROM product WHERE title = 'Dilmah t-Series Ceylon Silver Tips White Tea')
    RETURNING id
), new_stock AS (
    INSERT INTO stock (product_id, price, quantity, manufactured_date, expiry_date, discount_id, status_id, created_at, updated_at)
    SELECT id, 12500.0, 20, '2025-04-03', '2028-04-27',
           (SELECT id FROM discount WHERE coupon_code = 'DEFAULT'), (SELECT id FROM status WHERE value = 'APPROVED'), now(), now()
    FROM new_product
)
INSERT INTO product_images (pr_id, images)
SELECT new_product.id, photo.url
FROM new_product, (VALUES
        ('assets/images/productimages/bb344212-76a7-4863-9630-fa66ebeed0ba_484496649_1039406858221393_4070682483947037346_n.jpg'),
        ('assets/images/productimages/7beb988a-72e5-4e78-b395-771c9fc4f1c3_t-Series_-_Leaf_-_Tin_-_100g_x_6_-_Ceylon_Silver_Tips_White_Tea_-_81278-001-001_-_12827_-_Medium_8b78c4e1-9ea7-482e-a76a-601a1e6e5c5f.png')
    ) AS photo (url);

COMMIT;
