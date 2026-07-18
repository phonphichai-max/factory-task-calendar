# Supabase Setup Guide — Factory Task Calendar

Follow these steps in order to stand up a working Supabase backend for this
project. This build has no accounts, passwords, or name prompt — every
visitor is signed in anonymously with an auto-generated display name and
lands straight on the dashboard.

## 1. Create a Supabase project

1. Go to https://supabase.com/dashboard and click **New project**.
2. Choose an organization, name the project (e.g. `factory-task-calendar`),
   set a strong database password, and pick a region close to your plant/users.
3. Wait for provisioning to finish (~2 minutes).

## 2. Run the schema

1. In the Supabase Dashboard, open **SQL Editor**.
2. Open `supabase/schema.sql` from this repo, copy its full contents, paste
   into a new query, and click **Run**.
3. Confirm it completes without errors. This creates all tables, triggers,
   RLS policies (flat "any signed-in visitor" access — no roles), the two
   storage buckets (`task-attachments`, `avatars`), their storage policies,
   and adds `tasks` / `task_comments` / `notifications` to the
   `supabase_realtime` publication.

## 3. Enable anonymous sign-ins

Go to **Authentication > Sign In / Providers** and toggle **Allow anonymous
sign-ins** on. This is off by default in every new Supabase project — without
it, `supabase.auth.signInAnonymously()` (called from `lib/supabase/middleware.ts`
on every visitor's first request) fails, and nobody ever reaches the dashboard.

## 4. Run the seed data (optional, recommended for demos)

1. Open `supabase/seed.sql` — it inserts ~11 demo display names using fixed
   UUIDs (temporarily dropping and restoring the `profiles_id_fkey`
   constraint, since these aren't real signed-in sessions) so the sample
   tasks below have owners/assignees to point at.
2. Paste the full contents into the SQL Editor and run it. This inserts ~28
   tasks across all departments/categories/statuses, sample comments,
   activity log entries, 3 task templates, and a few notifications.

## 5. Verify storage buckets

The schema script already creates both buckets via SQL
(`insert into storage.buckets ...`). Double-check in **Storage** in the
Dashboard that you see:
- `task-attachments` (private)
- `avatars` (public)

If either is missing (e.g. the SQL insert was skipped), create them manually
with matching names/visibility, then re-run the storage policy section of
`schema.sql`.

## 6. Set environment variables

Copy `.env.example` to `.env.local` and fill in the three values from
**Project Settings > API**:

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000      # update to your deployed URL in production
```

## 7. Run the app

```
npm install
npm run dev
```

Visit `http://localhost:3000` — you'll land straight on `/dashboard` with the
seeded tasks visible, no prompt. Anyone else who opens the same URL gets the
same thing and has full read/write access — there is no login wall, so only
share the link with people you trust with that.
