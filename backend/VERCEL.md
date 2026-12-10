# Deploy CampusCal to Vercel

CampusCal runs on Vercel as a FrankenPHP container. Database records and uploaded images live in hosted PostgreSQL because Vercel instances are stateless.

## Before deploying

Set up:

- A hosted PostgreSQL database. The Vercel Marketplace offers Prisma Postgres on a free plan.
- A Vercel project linked to this `backend` folder. Use the Vercel CLI or connect a Git repository; Vercel Drop is for static sites.

Install Prisma Postgres from the Vercel Marketplace, choose the **Free** plan, and connect it to the `backend` project for Production. Vercel adds `DATABASE_URL` and, for newer databases, `DATABASE_URL_POOLED`.

In **Project Settings → Environment Variables**, set these for Production (and Preview if needed):

| Variable | Value |
| --- | --- |
| `APP_KEY` | Generate once with `php artisan key:generate --show`; keep it secret and stable |
| `APP_URL` | Your Vercel URL, including `https://` |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `LOG_CHANNEL` | `stderr` |
| `DB_CONNECTION` | `pgsql` (set by the deployment image) |
| `DATABASE_URL` | Prisma Postgres direct connection string |
| `DATABASE_URL_POOLED` | Prisma Postgres pooled connection string, if provided |
| `DB_SSLMODE` | `require` (set by the deployment image) |
| `SESSION_DRIVER` | `database` |
| `CACHE_STORE` | `database` |
| `QUEUE_CONNECTION` | `sync` |
Never commit `.env` or database passwords.

## Deploy from PowerShell

Open PowerShell in this `backend` folder:

```powershell
npm install -g vercel
vercel login
vercel link
```

Set `APP_URL` in Vercel settings. Pull the production database URL into a temporary Laravel environment file and migrate:

```powershell
composer install
vercel env pull .env.production --environment production
php artisan migrate --env=production --force
Remove-Item .env.production
vercel --prod
```

The admin command prompts for the first administrator's name, email, and password. Choose a unique password. `DemoEventsSeeder` publishes sample campus events and requires student, organizer, and administrator accounts; run it only when you want demo content in the live calendar.

For future schema changes, pull production variables into a temporary `.env.production`, run `php artisan migrate --env=production --force`, then remove the file. Migrations do not run on container startup.

## Deployment files

- `Dockerfile.vercel` builds the Vite assets and installs production PHP dependencies.
- `Caddyfile` serves Laravel's `public` directory and routes requests through `public/index.php`.
- `vercel.json` sends requests to the container service.
- Uploaded event posters and profile photos are stored in PostgreSQL and served through authenticated or public image routes.
- `.env` and local database files are excluded from deployment.

## Password reset email

The local configuration logs reset emails instead of sending them. To enable “Forgot password?” in production, add your SMTP provider's values in Vercel settings: `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SCHEME=tls`, and a verified `MAIL_FROM_ADDRESS` (plus `MAIL_FROM_NAME=CampusCal`).
