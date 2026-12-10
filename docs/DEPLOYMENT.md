# Vercel Deployment

## 1. Create a PostgreSQL database

Choose a free PostgreSQL provider such as Neon or Supabase:

1. Select the provider's free tier for a test deployment when available.
   **Neon:** create a project in the Neon console, select a region, and open
   **Connect** for the database. **Supabase:** create a project, set its
   database password and region, then open **Project Settings → Database →
   Connect**.
2. Copy the PostgreSQL connection string from the provider. Use the provider's direct connection
   string when applying Prisma migrations. For Vercel runtime traffic, use the
   provider's pooled connection string when available.
3. Keep the connection string private. Do not commit it or put it in client-side
   environment variables.

## 2. Configure and migrate the database

On a trusted local machine, install dependencies and create `.env` from the
placeholder file:

```powershell
npm ci
Copy-Item .env.example .env
```

Set `DATABASE_URL` in `.env` to the database connection string. Then apply the
checked-in migrations and create the initial OSA account and reference data:

```powershell
npx prisma migrate deploy
npm run db:seed
```

The standard seed requires `OSA_ADMIN_EMAIL` and `OSA_ADMIN_PASSWORD`. Use a
unique, strong OSA password and store it securely. It creates the initial OSA
admin, colleges, categories, sample organizations, and placeholder blocked
words. Do not run `npm run seed:demo` against production; that command creates
known demo credentials and sample activity.

`npm run build` runs `prisma generate` before building the Next.js app.

## Test accounts

To create or refresh a test student who is an officer of an existing active
organization, set `TEST_OFFICER_EMAIL`, `TEST_OFFICER_PASSWORD`, and
`TEST_OFFICER_ORG` in the current terminal session, then run:

```powershell
npm run seed:test-officer
```

The email must use `@gbox.ncf.edu.ph`, the password must be at least 12
characters, and the organization name must match an active organization
exactly. In PowerShell, enter the password without echoing or saving it to a
file:

```powershell
$env:TEST_OFFICER_EMAIL = Read-Host "Test officer school email"
$securePassword = Read-Host "Test officer password" -AsSecureString
$env:TEST_OFFICER_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password
$env:TEST_OFFICER_ORG = Read-Host "Existing active organization name"
npm run seed:test-officer
Remove-Item Env:TEST_OFFICER_EMAIL, Env:TEST_OFFICER_PASSWORD, Env:TEST_OFFICER_ORG
$securePassword.Dispose()
```

The script hashes the password using the registration settings, creates or
updates only the matching student account, and reuses or creates that student's
approved access request and organization access. It prints only the email and
organization name. Do not store test credentials in project files or commit
them.

## 3. Create the Vercel project

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the TigerOrgs GitHub
   repository.
3. Keep the detected Next.js framework and the default build command,
   `npm run build`.
4. Create a Vercel Blob store from the project storage dashboard and note its
   read/write token and public URL.
5. Configure the environment variables below for **Production**. Add Preview
   and Development values only when those deployments should connect to their
   own databases and services.
6. Deploy. Confirm the deployment can reach PostgreSQL and that the configured
   Blob store accepts image uploads.

## 4. Set environment variables

Set these in Vercel Project Settings → Environment Variables. Values must be
entered in the Vercel dashboard and must not be committed:

| Variable | Required configuration |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string. Use the pooled provider URL for Vercel runtime connections when available. Run `npx prisma migrate deploy` from a trusted environment with a direct URL if required by the provider. |
| `SESSION_SECRET` | Random signing secret at least 32 characters long. Keep the same value across instances/environments that share sessions. |
| `CRON_SECRET` | Random secret at least 32 characters long. Vercel uses it to send the cron authorization header. |
| `APP_URL` | Public origin of the deployed app, for example the assigned Vercel production domain. Do not include a path. |
| `SMTP_HOST` | Optional SMTP server hostname. For Gmail, use `smtp.gmail.com`. SMTP is preferred when all SMTP settings and `EMAIL_FROM` are configured. |
| `SMTP_PORT` | Optional SMTP port. For Gmail SSL, use `465`; the app connects securely. |
| `SMTP_USER` | Optional SMTP account username. |
| `SMTP_PASS` | Optional SMTP password or provider app password. Store it only as a server environment variable. |
| `EMAIL_FROM` | Verified sender address used by SMTP or Resend. |
| `RESEND_API_KEY` | Resend API key used when SMTP is not fully configured. |
| `BLOB_READ_WRITE_TOKEN` | Read/write token for the Vercel Blob store used for post images. |
| `BLOB_PUBLIC_BASE_URL` | HTTPS public origin of that Blob store. |

`OSA_ADMIN_EMAIL` and `OSA_ADMIN_PASSWORD` are needed when running the standard
`npm run db:seed` command; they are not required by the running app after the
admin has been seeded. Configure them in a trusted local environment rather
than exposing the password in deployment logs. `.env.example` lists these
seed-only values with empty placeholders.

Verification email delivery prefers SMTP when `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` are all set. For Gmail, enable
2-Step Verification and create an app password; configure `SMTP_HOST` as
`smtp.gmail.com` and `SMTP_PORT` as `465`. If SMTP is not fully configured,
the app uses Resend when `RESEND_API_KEY` and `EMAIL_FROM` are set. In
development, if neither service is configured, the verification link is
printed to the server console. Production requires a configured email provider.
Provider credentials and verification email contents are never logged.

## 5. Retention cron

The existing [vercel.json](../vercel.json) schedules
`GET /api/cron/retention` daily at `00:00 UTC`. Vercel sends
`Authorization: Bearer <CRON_SECRET>` when `CRON_SECRET` is configured; the
route rejects calls without the matching secret. The route logs run counts and
supports a dry run:

```text
GET /api/cron/retention?dryRun=true
Authorization: Bearer <CRON_SECRET>
```

Use the dry-run endpoint in a test deployment before allowing permanent
deletions. Do not expose the cron secret in browser code or public logs.

## 6. Verify the deployment

After deployment:

1. Confirm the app loads over HTTPS and the organization directory can query the
   deployed database.
2. Sign in with the seeded OSA account and confirm an unverified student cannot
   sign in.
3. Complete a registration/verification flow using a real authorized test
   mailbox.
4. Verify post image upload and delivery through Vercel Blob.
5. Review the scheduled cron configuration and run the authenticated dry run
   before the first production retention execution.
