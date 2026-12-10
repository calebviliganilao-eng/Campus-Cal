# CampusCal · MSU-IIT

CampusCal is a Laravel campus event bulletin with student, organizer, and administrator accounts.

## Deploy to Vercel

Follow [VERCEL.md](VERCEL.md). This project includes Vercel's FrankenPHP container setup. Production requires a hosted MySQL database and an S3-compatible object store; local `127.0.0.1` databases and container-local uploads cannot persist on Vercel.

## Run locally

Install PHP 8.2+, Composer 2, Node.js 22+, and MySQL. In PowerShell from this folder:

```powershell
composer install
Copy-Item .env.example .env
```

Set your local `DB_*` values in `.env`, then run:

```powershell
php artisan key:generate
php artisan migrate --seed
npm ci
npm run build
php artisan serve
```

The demo seeder is for local use only. Do not seed demo accounts into production.
