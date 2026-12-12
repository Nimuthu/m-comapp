# Hercey Backend API Documentation

## Overview
This document describes the REST API currently exposed by the backend controllers in this project.

- Runtime context path: `/hercey`
- API servlet mapping: `/api/*`
- Default local base URL: `http://localhost:8080/hercey/api`
- Images: `http://localhost:8080/hercey/` + the relative path returned by the API (e.g. `assets/images/productimages/x.jpg`)
- API style: Jersey (JAX-RS), JSON by default unless otherwise noted

## Authentication Model
The mobile app uses **Bearer tokens**.

1. `POST /users/login` returns a `token`.
2. Send it on every request: `Authorization: Bearer <token>`.
3. Endpoints marked **Auth: user** reject requests without a valid token:
   - HTTP `401 Unauthorized`
   - JSON body: `{"status":false,"message":"Authentication required. Please log in again."}`
   - Header: `X-Auth-Required: true`

When the app gets a `401`, it should clear the saved token and show the login screen.

- **Remember me on:** the token is valid for 30 days (`auth.token.remember.days`).
- **Remember me off:** the token is valid for 12 hours (`auth.token.session.hours`).

Only a SHA-256 hash of each token is stored (table `auth_tokens`). Logout deletes the token; changing or
resetting the password deletes the user's other tokens.

**Admin endpoints** (marked **Auth: admin**) use the server session from `POST /admin/login`
(cookie based, e.g. Postman). Without it they return `403`.

Passwords, email verification codes and reset codes are stored only as **BCrypt** hashes.

Password rule (register, reset, change): 8-20 characters with an uppercase letter, a lowercase letter,
a digit and a special character from `@#$%^&-+=()`, no spaces.

---

## 1) User API
Base path: `/users`

### `POST /users`
Register. The account starts as `PENDING` and a 6-digit code is emailed.

```json
{
  "firstName": "Nimal",
  "lastName": "Perera",
  "email": "nimal@example.com",
  "mobile": "0771234567",
  "password": "Secret@123",
  "confirmPassword": "Secret@123"
}
```
Response: `{"status": true, "message": "Account created. We sent a 6-digit verification code to your email."}`

### `POST /users/verify_account`
Verify the email with the code.
```json
{ "email": "nimal@example.com", "verificationCode": "123456" }
```

### `POST /users/resend-verification`
Email a new verification code (only for unverified accounts; the answer is the same either way).
```json
{ "email": "nimal@example.com" }
```

### `POST /users/login`
```json
{ "email": "nimal@example.com", "password": "Secret@123", "rememberMe": true }
```
Success:
```json
{
  "status": true,
  "message": "Login successful",
  "token": "q9X2...",
  "expiresAt": "2027-01-11T10:15:30Z",
  "rememberMe": true,
  "user": { "id": 1, "firstName": "Nimal", "lastName": "Perera", "email": "nimal@example.com", "mobile": "0771234567", "isSeller": false }
}
```
Failures: `"Invalid email or password"`; unverified accounts get `"needsVerification": true`
(show the verification screen); suspended accounts get a message to contact support.

### `POST /users/logout`
- Auth: user. Deletes the current token.

### `GET /users/me`
- Auth: user. Returns `{"status": true, "user": {...}}`. Call it on app start to check a saved token.

### `POST /users/forgot-password`
Email a 6-digit reset code (valid 15 minutes, can be re-sent after 60 seconds). The answer is always the same,
so it never reveals whether the email is registered.
```json
{ "email": "nimal@example.com" }
```

### `POST /users/verify-reset-code`
Check the code before showing the new-password screen (does not use it up). 5 wrong tries cancel the code.
```json
{ "email": "nimal@example.com", "verificationCode": "123456" }
```

### `POST /users/reset-password`
Set a new password with the code. Logs out every device. An unverified account becomes verified,
because the code proves the user owns the email.
```json
{
  "email": "nimal@example.com",
  "verificationCode": "123456",
  "password": "NewSecret@123",
  "confirmPassword": "NewSecret@123"
}
```

---

## 2) Admin API
Base path: `/admin`

### `POST /admin/login`
Admin login.

- Content-Type: `application/json`
- Body:
```json
{
  "email": "admin@example.com",
  "password": "Admin@123"
}
```
- Response: JSON string from `AdminService.adminLogin(...)`

### `POST /admin/create`
Create an admin account.

- Auth: admin

- Content-Type: `application/json`
- Body (from `AdminDTO`):
```json
{
  "firstName": "System",
  "lastName": "Admin",
  "email": "admin@example.com",
  "password": "Admin@123",
  "confirmPassword": "Admin@123",
  "mobile": "0771234567"
}
```
- Response: JSON string from `AdminService.createAdmin(...)`

### `GET /admin/logout`
Admin logout.

- Response: `200 OK` (invalidates session if it exists)

---

## 3) Admin Dashboard API
Base path: `/admin/dashboard`

All endpoints in this section require **Auth: admin**.

### Stats and lists
- `GET /admin/dashboard/stats` - Dashboard summary counts
- `GET /admin/dashboard/seller-applications` - All seller applications
- `GET /admin/dashboard/product-approvals` - All products for approval queue
- `GET /admin/dashboard/users` - All users
- `GET /admin/dashboard/products` - All products for management

### Seller actions
- `POST /admin/dashboard/seller-applications/approve`
- `POST /admin/dashboard/seller-applications/reactivate`

Body:
```json
{ "id": 12 }
```

### Product approval actions
- `POST /admin/dashboard/product-approvals/approve`
- `POST /admin/dashboard/product-approvals/reactivate`

Body:
```json
{ "id": 101 }
```

### User status action
- `POST /admin/dashboard/users/update-status`

Body:
```json
{ "id": 45, "status": "ACTIVE" }
```

### Product management actions
- `POST /admin/dashboard/products/remove`
- `POST /admin/dashboard/products/reactivate`

Body:
```json
{ "id": 101 }
```

- Response for all above: JSON string from relevant service methods

---

## 4) Content API
Base path: `/data`

- `GET /data/fresh-deals` - Fresh deal products/content
- `GET /data/cities` - List of cities
- `GET /data/categories` - List of categories
- `GET /data/tea-gallery` - Tea gallery content

Response: JSON string from `ContentService` / `CityService`

---

## 5) Product API
Base path: `/product`

### `POST /product/addProduct`
Create a product with images and stock dates.

- Auth: user
- Content-Type: `multipart/form-data`
- Parts:
  - `product` (stringified JSON mapped to `ProductDTO`)
  - `images` (one or more files)
  - `mfd_epd` (stringified JSON mapped to `StockDTO`)

Example `product` JSON:
```json
{
  "title": "Green Tea",
  "description": "Premium tea",
  "weight": 0.5,
  "length": 10,
  "width": 8,
  "height": 15,
  "price": 1500,
  "qty": 25,
  "category": 3
}
```

Example `mfd_epd` JSON:
```json
{
  "manufacturedDate": "2026-05-10",
  "expirationDate": "2027-05-10"
}
```

### `POST /product/advanced-search`
Advanced product search.

- Content-Type: `application/json`
- Body: JSON object (criteria interpreted by `ProductService.loadAdvancedSearchData(...)`)

### `GET /product/product-data`
Get product data list.

### `GET /product/single-product?id={id}`
Get one product by query parameter `id`.

### `GET /product/seller-products`
Get products of current seller.

- Auth: user

Response (all): JSON string from `ProductService`

---

## 6) Cart API
Base path: `/user-carts`

All endpoints in this section require **Auth: user**. The cart belongs to the user of the token; a user can
only read or change their own cart lines. Every reply has `status` and `message`.

### `POST /user-carts/cart?productId={id}&qty={qty}`
Add a product to the cart (or add to the quantity already there).
- `qty` must be 1 or more, and the cart total for that product can't go above the stock.
- Errors: `"Only 20 in stock, and you already have 3 in your cart."`, `"This product is out of stock."`, `"Product not found."`

### `GET /user-carts/load-cart`
The user's cart. An empty cart is `status: true` with an empty list.
```json
{
  "status": true,
  "message": "",
  "cartList": [
    {
      "cartId": 4,
      "productId": 7,
      "stockId": 7,
      "title": "Dilmah t-Series Ceylon Silver Tips White Tea",
      "price": 12500.0,
      "qty": 2,
      "availableQty": 20,
      "images": ["assets/images/productimages/..."]
    }
  ]
}
```
`availableQty` is the current stock; if it drops below `qty` the app asks the user to lower the quantity.

### `PUT /user-carts/update-qty?cartItemId={id}&qty={qty}`
Set the quantity of a cart line. `qty` must be 1 or more (use remove to take a line out) and not above the stock.

### `DELETE /user-carts/remove?cartItemId={id}`
Remove a cart line.

---

## 7) Checkout API
Base path: `/checkout`

Requires **Auth: user**. The mobile app uses cash on delivery (`summary` + `place-order`).

### `GET /checkout/summary?cityId={id}`
Prices of the current cart. Without `cityId` only the subtotal is returned.
```json
{
  "status": true,
  "message": "",
  "itemCount": 3,
  "subtotal": 1890.0,
  "deliveryType": "Within City",
  "deliveryFee": 250.0,
  "total": 2140.0
}
```
Delivery is `Within City` (Rs. 250) when every seller in the cart ships from the delivery city, otherwise
`Out of City` (Rs. 450). Prices come from the `delivery_types` table.

### `POST /checkout/place-order`
Places a cash-on-delivery order from the cart. In one transaction it saves the order and its items
(status `PENDING`), takes the quantities out of stock and empties the cart. If anything fails, for example an
item sold out meanwhile, nothing is changed.

- Content-Type: `application/json`
- Body: a saved address
```json
{ "addressId": 2 }
```
- or a new address (saved as the user's primary address):
```json
{ "lineOne": "No. 45, Flower Road", "lineTwo": "", "cityId": 1, "postalCode": "00700" }
```
`lineOne` is required (max 45 characters), `lineTwo` is optional (max 45), `postalCode` is 5 digits.

Response: the new order, in the same shape as `GET /orders/{orderId}` (see Orders API):
```json
{ "status": true, "message": "Order placed.", "order": { "orderId": 1, "orderNumber": "#00001", "status": "PENDING", "...": "..." } }
```
The order keeps a copy of the delivery address, the delivery fee and each item's price, so it still shows
what was paid if prices or the user's addresses change later.

Errors: `"Your cart is empty."`, `"Address line 1 is required."`, `"Please select your city."`,
`"Enter a valid 5-digit postal code."`, `"Only 2 left of <product>. Lower the quantity in your cart and try again."`

### `POST /checkout/checkout-process`
PayHere card checkout of the Hercey web store (creates a pending order and returns PayHere payment details).
Not used by the mobile app.

---

## 8) Orders API
Base path: `/orders`. Requires a signed-in user; only the user's own orders are returned.
Orders are created by `POST /checkout/place-order`.

`status` is worked out from the order and its items: `PENDING` (placed, nothing packed yet), `PACKING`
(a seller has started on it), `DELIVERED` (every item delivered) or `CANCELLED`.

### `GET /orders`
The user's orders, newest first.
```json
{
  "status": true,
  "message": "",
  "orders": [
    {
      "orderId": 2,
      "orderNumber": "#00002",
      "placedAt": "12 Dec 2026, 10:34 PM",
      "status": "PENDING",
      "itemCount": 3,
      "total": 2140.0,
      "itemSummary": "Jaf Tea Pure Ceylon Spiced Chai and 1 more",
      "image": "assets/images/productimages/x.jpg"
    }
  ]
}
```
With no orders: `orders` is `[]` and `message` is `"You haven't placed any orders yet."`

### `GET /orders/{orderId}`
One order with its items.
```json
{
  "status": true,
  "message": "",
  "order": {
    "orderId": 2,
    "orderNumber": "#00002",
    "placedAt": "12 Dec 2026, 10:34 PM",
    "status": "PENDING",
    "canCancel": true,
    "paymentMethod": "Cash on delivery",
    "itemCount": 3,
    "subtotal": 1890.0,
    "deliveryType": "Within City",
    "deliveryFee": 250.0,
    "total": 2140.0,
    "address": "No. 45, Flower Road, Colombo 00700",
    "items": [
      {
        "orderItemId": 3,
        "productId": 6,
        "title": "Jaf Tea Pure Ceylon Spiced Chai",
        "image": "assets/images/productimages/x.jpg",
        "qty": 3,
        "price": 630.0,
        "lineTotal": 1890.0,
        "status": "PENDING"
      }
    ]
  }
}
```
Errors: `"Order not found."` (also for another user's order).

### `PUT /orders/{orderId}/cancel`
Cancels a cash-on-delivery order while it is still `PENDING`. In one transaction the order and its items
become `CANCELLED` and the quantities go back into stock. Returns the updated order, as above, with
`"message": "Order cancelled."`

Errors: `"Order not found."`, `"This order is already cancelled."`,
`"This order is already being packed, so it can't be cancelled."`

---

## 9) Payment API
Base path: `/payments`

### `GET /payments/return`
Payment provider success return callback.

- Produces: `application/json`

### `GET /payments/cancel`
Payment provider cancel callback.

- Produces: `application/json`

### `POST /payments/notify`
Payment provider server-to-server notification.

- Content-Type: `application/x-www-form-urlencoded`
- Produces: `text/plain`
- Response body: `Payment notification processed`

---

## 10) Profile API
Base path: `/profiles`

All endpoints in this section require **Auth: user** (no token = `401`).

### `PUT /profiles/update-profile`
Change the first name, last name and mobile number. The email is the login and can't be changed.

- Content-Type: `application/json`
- Body:
```json
{
  "firstName": "Nimal",
  "lastName": "Perera",
  "mobile": "0771234567"
}
```
- Rules: names required, up to 50 characters; mobile must look like `07XXXXXXXX`.
- Response:
```json
{
  "status": true,
  "message": "Profile updated.",
  "user": { "id": 8, "firstName": "Nimal", "lastName": "Perera", "email": "nimal@example.com", "mobile": "0771234567", "isSeller": false }
}
```

### `PUT /profiles/update-password`
Change the password (the current password is checked). Signs out the user's other devices; the device that made the call stays signed in.

- Content-Type: `application/json`
- Body:
```json
{
  "password": "OldPassword@123",
  "newPassword": "NewPassword@123",
  "confirmPassword": "NewPassword@123"
}
```
- Refused with a message when: a field is empty, the new password breaks the password rules, the two new passwords differ, the new password equals the current one, or the current password is wrong.
- Response: `{ "status": true, "message": "Password changed. Any other devices have been signed out." }`

### Address book
Every address call answers with the user's whole address list, default address first, then newest:
```json
{
  "status": true,
  "message": "Address saved.",
  "addresses": [
    { "id": 12, "lineOne": "No. 3, Lake Drive", "lineTwo": "", "cityId": 7, "cityName": "Galle", "postalCode": "80000", "isPrimary": true }
  ]
}
```
`isPrimary` marks the default delivery address, which checkout picks first. A user has at most one.

### `GET /profiles/addresses`
List the user's addresses (`message` is empty).

### `POST /profiles/addresses`
Add an address.

- Body:
```json
{ "lineOne": "No. 3, Lake Drive", "lineTwo": "", "cityId": 7, "postalCode": "80000", "primary": true }
```
- Rules: `lineOne` required, lines up to 45 characters, `cityId` must exist, `postalCode` is 5 digits.
- The first address, or one sent with `"primary": true`, becomes the default.
- Up to 10 addresses per user.

### `PUT /profiles/addresses/{addressId}`
Edit an address. Same body and rules as adding. `"primary": true` also makes it the default; `false` leaves the default as it is.

### `PUT /profiles/addresses/{addressId}/primary`
Make an address the default.

### `DELETE /profiles/addresses/{addressId}`
Delete an address. If it was the default, the newest remaining address becomes the default.
A seller can't delete the address their shop uses. Past orders keep their own copy of the address, so they are not affected.

An address that belongs to another user is answered with "That address was not found."

---

## 11) Seller API
Base path: `/seller`

All endpoints in this section require **Auth: user**.

### `GET /seller/seller-status`
Get seller status/details for current session user.

- Produces: `text/html`
- Body used by frontend as JSON text.

### `POST /seller/apply-for-seller`
Apply to become a seller.

- Content-Type: `application/json`
- Session user is read from `request.getSession().getAttribute("user")`
- Body (common fields):
```json
{
  "companyName": "Hercey Organics",
  "companyMobile": "0771234567",
  "companyEmail": "seller@example.com",
  "lineOne": "No 10, Flower Rd",
  "lineTwo": "Colombo 07",
  "postalCode": "00700",
  "cityId": 1
}
```

### `POST /seller/update-seller`
Update seller profile.

- Content-Type: `application/json`
- Body mapped to `SellerDTO`

### `GET /seller/shipments`
Get seller shipment list.

### `PATCH /seller/shipments/{itemId}/status`
Update shipment item status.

- Content-Type: `application/json`
- Body:
```json
{ "status": "SHIPPED" }
```

Response: JSON string from seller services

---

## 12) Report API (Admin PDFs)
Base path: `/admin/report`

All endpoints in this section require **Auth: admin**.

Each endpoint returns a generated PDF file.

- `GET /admin/report/sellers` -> `seller_applications.pdf`
- `GET /admin/report/product-approvals` -> `product_approvals.pdf`
- `GET /admin/report/users` -> `users.pdf`
- `GET /admin/report/products` -> `products.pdf`

Response content type: `application/pdf`

---

## 13) Test API
Base path: `/test`

### `GET /test`
Returns plain text `Hello World!`

### `POST /test`
Echo endpoint.

- Content-Type: `application/json`
- Produces: `application/json`
- Returns request body as-is

---

## Response Shape Notes
Most business endpoints return JSON with this common pattern (service-dependent):

```json
{
  "status": true,
  "message": "Operation completed"
}
```

Many responses also include data arrays/objects (for example `users`, `products`, `sellers`, cart items, profile data).

## Source of Truth
This document is generated from these controllers:

- `src/main/java/com/hercey/controller/api/UserController.java`
- `src/main/java/com/hercey/controller/api/AdminController.java`
- `src/main/java/com/hercey/controller/api/AdminDashboardController.java`
- `src/main/java/com/hercey/controller/api/ContentController.java`
- `src/main/java/com/hercey/controller/api/ProductController.java`
- `src/main/java/com/hercey/controller/api/CartController.java`
- `src/main/java/com/hercey/controller/api/CheckoutController.java`
- `src/main/java/com/hercey/controller/api/OrderController.java`
- `src/main/java/com/hercey/controller/api/PaymentController.java`
- `src/main/java/com/hercey/controller/api/ProfileController.java`
- `src/main/java/com/hercey/controller/api/SellerController.java`
- `src/main/java/com/hercey/controller/api/ReportController.java`
- `src/main/java/com/hercey/controller/TestController.java`


