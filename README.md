# Hercey Mobile

A cross-platform M-Commerce app for herbal products (teas, herbal remedies, perfumes, beauty), built with
React Native for the HHDP I (React Native) assessment.

## Tech stack

| Part | Technology |
|---|---|
| Mobile app (`FE/`) | React Native, Expo, TypeScript |
| Backend (`BE/`) | Java 17, Jersey REST API on embedded Tomcat, Hibernate ORM |
| Database (`DB/`) | PostgreSQL |

## Project structure

```
BE/   REST API: accounts (BCrypt, email verification, forgot password, token login), products,
      cart, cash-on-delivery checkout and orders, profiles, sellers, admin
DB/   PostgreSQL scripts: create database, schema, starting data
FE/   Expo React Native app (Expo Router): onboarding, login with "Remember me", registration,
      email verification, forgot/reset password, product list and details, cart, checkout,
      My orders (track and cancel), favourites, edit profile, change password, address book
```

## Getting started

### 1. Database
See [`DB/README.md`](DB/README.md): run `db.sql`, `schema.sql`, `seed.sql`, then `products.sql` for the sample products.

### 2. Backend
```bash
cd BE
# copy src/main/resources/app.properties.example to app.properties and fill in your values
mvn compile exec:java      # http://localhost:8080/hercey/api
```
Details: [`BE/README.md`](BE/README.md)

### 3. Mobile app
```bash
cd FE
npm install
cp .env.example .env       # set EXPO_PUBLIC_API_URL to http://<your PC's IP>:8080/hercey/api
npm start                  # scan the QR code with Expo Go
```
The phone and the PC must be on the same Wi-Fi. If the app can't reach the server, allow Java through
Windows Firewall for private networks.

### Mobile app structure
```
src/app/              screens (Expo Router: each file is a route)
  _layout.tsx         loads fonts, restores the saved login, guards which screens are reachable
  onboarding.tsx      intro slides, shown once
  (auth)/             login, register, verify-email, forgot-password, reset-password
  (tabs)/             signed-in area: Home (product list), Cart, Account
  product/[id].tsx    product details and "Add to cart"
  checkout.tsx        delivery address, cash on delivery, order summary
  order-placed.tsx    order confirmation
  orders.tsx          My orders: every order with its status
  favourites.tsx      products saved with the heart (stored on the phone)
  order/[id].tsx      one order: progress, items, delivery, total; cancel while pending
  profile/            edit.tsx (name and mobile), password.tsx (change password)
  addresses/          index.tsx (address book), new.tsx, [id].tsx (edit an address)
src/features/<name>/  feature code (state, API calls, types, components): auth, onboarding,
                      products, categories, cart, checkout, orders, profile, addresses, favourites
src/components/       shared UI: ui/ (Button, TextField, QuantityStepper...), common/ (Screen)
src/services/         api/client.ts (HTTP + token), storage/ (AsyncStorage, SecureStore)
src/theme/            colours, spacing and fonts from the Hercey brand
```

**Where data is saved on the phone**
| Data | Storage | Why |
|---|---|---|
| Intro slides seen, remembered email, last profile | AsyncStorage | Plain app data, not secret |
| Last loaded cart (with its owner's id) | AsyncStorage | The cart shows at once on launch and while offline |
| Favourite products, one list per user | AsyncStorage | Kept only on the phone: they stay after signing out and work offline |
| Login token (only with "Remember me") | SecureStore (Keystore / Keychain) | It works like a password, so it is encrypted |
