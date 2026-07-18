# Quick Start — copy/paste checklist

Follow these in order. Each code block is meant to be copied as-is (only replace the bracketed placeholders).

No accounts, no passwords, no name prompt: anyone who opens the link is signed in automatically (anonymously) and lands straight on the dashboard. Each visitor gets an auto-generated display name; they can pick a nicer one any time via "Change name" in the sidebar, but it's never required. There's nothing to invite, no roles to assign — everyone can view, create, edit, and delete anything.

---

## 1. Create the Supabase project

Go to https://supabase.com/dashboard → **New project** → name it, set a DB password, pick a region → wait ~2 min for provisioning.

---

## 2. Run the schema (SQL Editor → New query)

Open `supabase/schema.sql` in the unzipped project, select all, copy, paste into the SQL Editor, click **Run**.

(This file creates every table, trigger, RLS policy, and the two storage buckets in one shot. It's safe to re-run if something fails partway; it uses `if not exists` / `or replace` everywhere.)

---

## 3. Enable anonymous sign-ins

**Authentication → Sign In / Providers** in the Supabase dashboard → toggle **Allow anonymous sign-ins** on. This is off by default and is required — without it, every visitor gets a session error and never reaches the dashboard.

---

## 4. Seed demo data (optional but recommended)

Open `supabase/seed.sql`, copy all, paste into SQL Editor, **Run**. This adds ~11 demo display names and ~28 sample tasks across every department so the dashboard/calendar aren't empty. These are just names on sample tasks — nobody "logs in" as them, since there's no login.

---

## 5. Environment variables

In the project root, create `.env.local` with this content, filled in from **Project Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=https://[your-project-ref].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[your anon public key]
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## 6. Install and run

```bash
npm install
npm run dev
```

Open `http://localhost:3000` → you'll land straight on `/dashboard`, no prompt. Anyone else with the link gets the same thing.

---

## 7. Deploy (when ready)

```bash
git init && git add . && git commit -m "Factory Task Calendar"
# push to GitHub, then in vercel.com: Import Project → select the repo
```

In Vercel → Project Settings → Environment Variables, paste the same 3 variables from step 5, but set `NEXT_PUBLIC_SITE_URL` to your production URL (e.g. `https://factory-task-calendar.vercel.app`). Redeploy.

**Anyone with the production URL has full read/write access to all tasks — there is no login wall.** Only share the link with people you trust with that; if you need access control later, that's a bigger change (bringing back real accounts and RLS-based permissions).
