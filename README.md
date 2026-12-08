# TigerOrgs

TigerOrgs is a centralized web platform for the student organizations of Naga College Foundation (NCF).

## Requirements

- Node.js 20.9 or later
- npm
- PostgreSQL

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file from the example. In PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `DATABASE_URL` to your PostgreSQL connection string, replace `OSA_ADMIN_PASSWORD` with a strong local password before seeding, and set `SESSION_SECRET` to a random secret of at least 32 characters.

   For verification email delivery, set `RESEND_API_KEY` and `EMAIL_FROM` from your Resend account. In development, if `RESEND_API_KEY` is blank, the verification URL is printed to the server console. Set `APP_URL` to the public site origin when deploying.

   For organization post images, create a public Vercel Blob store and set `BLOB_READ_WRITE_TOKEN` plus `BLOB_PUBLIC_BASE_URL` to that store's public base URL. Images are limited to 2 MB and JPEG, PNG, or WebP; only their Blob path is stored in PostgreSQL.

   For the daily Vercel retention Cron, set `CRON_SECRET` to a random secret of at least 32 characters in the deployment environment. The job runs at 00:00 UTC, requires `Authorization: Bearer <CRON_SECRET>`, and logs its run ID and deletion counts. Test it without making changes by requesting `/api/cron/retention?dryRun=true` with the same header.

3. Create the database named in `DATABASE_URL`, then apply the Prisma schema:

   ```bash
   npm run db:migrate -- --name init
   ```

4. Generate the Prisma Client and seed initial data:

   ```bash
   npm run db:generate
   npm run db:seed
   ```

   The seed creates one OSA admin, the six colleges, six organization categories, eight sample organizations, and three clearly marked blocked-word placeholders. It is safe to run again.

   For a disposable development/test database, use `npm run seed:demo` to create the demo accounts and sample activity. Do not run the demo seed in production; its credentials are documented in [docs/DEMO_ACCOUNTS.md](./docs/DEMO_ACCOUNTS.md).

5. Start the development server:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

## Useful commands

- `npm run lint` — lint the project
- `npm test` — run unit tests
- `npm run build` — generate Prisma Client and build the Next.js app
- `npm run db:studio` — open Prisma Studio
- `npm run seed:demo` — add or refresh demo accounts and sample activity in a development/test database

Never commit `.env`; it contains local credentials. The committed `.env.example` contains placeholders only.

## Authentication

- Student registration is restricted to `@gbox.ncf.edu.ph` email addresses and departments in `src/lib/constants/departments.ts`.
- New accounts cannot sign in until their 24-hour email verification link is used.
- OSA admin accounts are created by the seed script, not through registration.
- Signed session cookies last seven days. `/account` is protected and supports changing the current password and signing out.
- `/organizations` lists active organizations with server-side search, category/college filters, and pagination. Organization profiles show only visible, non-deleted posts. Profile management requires approved organization access.
- Students can submit and track organization access requests. OSA admins review pending requests at `/admin/access-requests`; approval grants organization access. Submission limits are configured in `src/lib/accessRules.ts`.
- `/feed` shows visible organization posts, with a load-more feed. Approved officers can create, edit, and soft-delete posts from their organization profile.
- Signed-in users can comment on visible posts and delete their own comments. Approved officers can hide or remove comments on their organization’s posts; hidden comments are only visible to the author and that organization’s officers.
- New and edited post text, post types, and comments are checked against the OSA-managed blocked-word list before saving.
- Signed-in users can report visible posts or comments with a reason and optional note. OSA admins review reports at `/admin/reports`; hiding or removing content resolves the report, while dismissal leaves content unchanged.
- OSA admins can use `/admin` to review pending request/report counts, manage blocked words, and issue a temporary student password after looking up the school ID and confirming in-person identity verification.
- The daily retention job permanently removes expired content and storage images, old resolved reports and reviewed requests, and old unverified accounts. If expired content has newer retained reports, the report keeps a content snapshot; approved organization access remains after its old access request is purged.
