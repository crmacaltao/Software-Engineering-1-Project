# TigerOrgs Project Context

## Project

TigerOrgs is a centralized web platform for the 46 student organizations of Naga College Foundation (NCF).

There are only two account roles:

- `STUDENT`
- `OSA_ADMIN`

Do not define or implement an `Officer` role. "Officer" is an informal label for a student who has an approved `OrganizationAccess` record linked to one organization.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- PostgreSQL through Prisma
- bcrypt for password hashing
- Signed, httpOnly cookie sessions using `jose`
- Next.js route handlers and server actions for backend logic

Never expose database credentials or secrets to client code.

## Authentication and Accounts

- Student registration accepts only email addresses ending in `@gbox.ncf.edu.ph`.
- Users may log in with their email or school ID.
- New accounts remain unverified and cannot log in until their emailed verification link is used.
- Verification tokens must be time-limited.
- Department is selected during registration from a fixed list stored in one constants file.
- `OSA_ADMIN` accounts are seeded; they must not be registerable.
- Forgotten passwords are reset in person by OSA through a temporary password. Do not implement email password recovery.

## Authorization

Centralize authorization in one helper module with these helpers:

- `requireUser`
- `requireAdmin`
- `requireOrgOfficer(orgId)`

Every protected route or server action must call the appropriate helper.

An organization officer is a student granted approved `OrganizationAccess` for the organization. Authorization must check both organization membership and approval status.

## Content Rules

Posts and comments must use:

- A status of `VISIBLE`, `HIDDEN`, or `REMOVED`
- A `deleted_at` field

Hidden or removed content must be retained in the database but not displayed in normal user-facing lists or details.

## Out of Scope

Do not implement or add:

- Chat
- Likes or reactions
- Push notifications
- Payments
- Mobile app
- AI moderation
- Facebook integration

## UI and Code Style

- Use Tailwind CSS.
- Use dark green `#14532d` as the primary color.
- Use gold `#eab308` as the accent color.
- Follow a mobile-first layout.
- Prefer clean cards and simple, readable components.
- Keep code simple and include comments only where they help students explain a non-obvious decision.
- Follow existing project conventions and avoid unnecessary abstractions.

## GIT WORKFLOW

Follow this workflow after finishing every task:

1. Make sure the project builds (run `npm run build`) and there are no TypeScript errors. If it fails, fix it before committing.
2. Never commit `.env` or any secrets. Confirm `.env` is in `.gitignore`.
3. Run `git add .`, then commit with a Conventional Commit message that names the module, for example:

   `feat(comments): add comments and officer moderation`

   Use `feat` / `fix` / `chore` / `docs` prefixes.
4. Run `git push origin main`. If the push is rejected, run `git pull --rebase origin main` and push again.
5. Finish your reply by stating the commit message and whether the push succeeded.
