# Hercey backend (BE)

REST API for the Hercey mobile shop (herbal products). Based on the Hercey web project's backend,
adapted for the React Native app in `../FE`.

| | |
|---|---|
| Language | Java 17, Maven |
| Server | Embedded Tomcat 10.1 + Jersey 3.1 (JAX-RS) |
| Database | PostgreSQL (`hhdp_mcom_db`) via Hibernate ORM 6.1 |
| Security | BCrypt password hashing, Bearer token login with "Remember me" |
| Email | Jakarta Mail over Gmail SMTP (verification and password-reset codes) |
| Payments | PayHere sandbox (optional) |

## Setup

1. **Database:** run the scripts in [`../DB`](../DB/README.md) (`db.sql`, `schema.sql`, `seed.sql`).
2. **Settings:** copy `src/main/resources/app.properties.example` to `src/main/resources/app.properties`
   and fill in:
   - `db.password`: your PostgreSQL password
   - `mail.username` / `mail.password` / `app.mail`: a Gmail address and its 16-character **App password**
     (Google Account > Security > 2-Step Verification > App passwords). Leave `mail.username` empty and the
     codes are printed in the server console instead.
   - `payhere.*` and `app.public.url`: only needed for online payments.

   `app.properties` is git-ignored, so these values never reach GitHub.
3. **Run** (from this `BE` folder):

   ```bash
   mvn compile exec:java
   ```

   The API is at `http://localhost:8080/hercey/api`, and images at `http://localhost:8080/hercey/assets/images/...`.
   Phones on the same Wi-Fi use your PC's IP instead of `localhost`.

## How login works

1. `POST /api/users` registers the account (status `PENDING`) and emails a 6-digit code.
2. `POST /api/users/verify_account` with the code sets the status to `VERIFIED`.
3. `POST /api/users/login` with `{email, password, rememberMe}` returns a `token`.
4. The app sends `Authorization: Bearer <token>` on every request. Protected endpoints answer `401` without it.
   - **Remember me on:** the token lasts 30 days and the app stores it securely, so the user stays logged in.
   - **Remember me off:** the token lasts 12 hours and the app keeps it in memory only.
5. `POST /api/users/logout` deletes the token on the server.

**Forgot password:** `forgot-password` emails a code (valid 15 minutes, 5 tries), `verify-reset-code` checks it,
and `reset-password` sets the new password and logs out every device.

Full endpoint list: [`docs/backend-api.md`](docs/backend-api.md).

## Security notes

- Passwords, verification codes and reset codes are stored only as BCrypt hashes (cost 12).
- Login tokens are 256-bit random values; only their SHA-256 hash is stored (`auth_tokens`).
- Login and forgot-password answers don't reveal whether an email is registered.
- Cart, checkout, profile and seller endpoints need a logged-in user (`@IsUser`).
  Admin dashboard, reports and admin creation need an admin session (`@IsAdmin`).

## Project layout

```
src/main/java/com/hercey/
├── Main.java            starts Tomcat + Jersey
├── Annotation/          @IsUser, @IsAdmin (route guards)
├── config/              Jersey setup
├── controller/api/      REST endpoints
├── dto/                 request/response objects
├── entity/              Hibernate entities (database tables)
├── mail/                email templates
├── middleware/          BearerTokenFilter, AuthFilter, AdminAuthFilter
├── provider/            mail sender
├── service/             business logic
├── util/                Env, HibernateUtil, PasswordUtil, TokenUtil, PayHereUtil
└── validation/          regex rules (email, mobile, password)
src/main/resources/      hibernate.cfg.xml, app.properties(.example)
src/main/webapp/         web.xml and served images (category icons, uploaded product photos)
```
