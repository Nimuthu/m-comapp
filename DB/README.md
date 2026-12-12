# Database (PostgreSQL)

Run these three scripts in order. They are written for PostgreSQL 18 (`hhdp_mcom_db`).

| # | File | What it does | Connect to |
|---|---|---|---|
| 1 | `db.sql` | Drops and re-creates the `hhdp_mcom_db` database | `postgres` |
| 2 | `schema.sql` | Creates all tables, keys and constraints | `hhdp_mcom_db` |
| 3 | `seed.sql` | Adds statuses, categories, cities, delivery charges, the "no discount" row and a default admin | `hhdp_mcom_db` |
| 4 | `products.sql` | Adds the 7 teas from the original Hercey store, owned by a "Hercey Store" seller (optional, safe to run twice) | `hhdp_mcom_db` |

From this folder, in PowerShell:

```powershell
$psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
& $psql -U postgres -d postgres     -f db.sql
& $psql -U postgres -d hhdp_mcom_db -f schema.sql
& $psql -U postgres -d hhdp_mcom_db -f seed.sql
& $psql -U postgres -d hhdp_mcom_db -f products.sql
```

You can also open each file in pgAdmin's Query Tool and run it, connected to the database shown above.

> `db.sql` deletes the database and everything in it. Only run it to start from scratch.

## Default admin

`admin@hercey.com` / `Admin@123` (stored as a BCrypt hash). Change it after the first login.

## Notes

- Passwords, email verification codes and password-reset codes are stored only as **BCrypt hashes**.
- Mobile login tokens are stored only as **SHA-256 hashes** in `auth_tokens`.
- The backend starts with `hibernate.hbm2ddl.auto=validate`: it checks these tables match the code and stops with an error if they don't, but it never changes the database itself.
