# Factory Task Calendar

A calendar, task management, reminder, and reporting system built for a Plant Manager running a frozen tuna manufacturing facility. It combines a dashboard, a full Day/Week/Month/Agenda calendar with drag-and-drop, rich task records, and exportable reports in one app.

**No accounts, no passwords, no name prompt.** Anyone who opens the link is signed in automatically (anonymously) and lands straight on the dashboard — there are no roles, no invitations, and everyone can view, create, edit, and delete anything. Each visitor gets an auto-generated display name (e.g. "Visitor a1b2"); anyone can pick a nicer one any time via the sidebar's "Change name" link, but it's never required. Only share the URL with people you trust with full access.

## Tech stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/ui-style components on Radix primitives
- **Backend/DB:** Supabase (PostgreSQL, Anonymous Auth, Storage, Realtime)
- **Charts/exports:** Recharts, SheetJS (`xlsx`), `jspdf` + `jspdf-autotable`

## Folder structure

```
factory-task-calendar/
├─ app/
│  ├─ (auth)/welcome/page.tsx      Optional "Change name" screen (never a gate)
│  ├─ (dashboard)/                 App shell
│  │  ├─ layout.tsx                Sidebar + topbar shell
│  │  ├─ dashboard/page.tsx        Summary cards + charts
│  │  ├─ calendar/page.tsx         Day/Week/Month/Agenda calendar
│  │  ├─ tasks/page.tsx            Search, filter, list, task modal
│  │  ├─ reports/page.tsx          Reports + CSV/Excel/PDF export
│  │  └─ settings/page.tsx         Your display name, departments/categories reference
│  └─ api/
│     ├─ tasks/route.ts            GET (list+filters) / POST (create)
│     ├─ tasks/[id]/route.ts       GET / PATCH / DELETE
│     ├─ tasks/[id]/comments/      GET / POST
│     ├─ tasks/[id]/attachments/   GET (signed URLs) / POST (upload)
│     └─ reports/export/route.ts   Report data + CSV export
├─ components/
│  ├─ ui/                          Button, Card, Dialog, Select, Table, Toast, ...
│  ├─ layout/                      Sidebar, Topbar, ThemeToggle, ThemeProvider, LanguageToggle, LanguageProvider
│  ├─ dashboard/                   Summary cards, charts, upcoming list
│  ├─ calendar/                    Month/Week/Day/Agenda views + DnD
│  ├─ tasks/                       Task modal, list, filters, search, cards
│  └─ reports/                     Reports panel + exporters
├─ lib/
│  ├─ constants.ts                 Departments, categories, statuses, priorities (task-organizing tags, not permissions)
│  ├─ types.ts                     Task, Profile, DashboardCounts, etc.
│  ├─ i18n.ts                      EN/TH UI copy, lifted from the prototype's STR{} dictionary
│  ├─ utils.ts                     cn(), derivedStatusLabel(), formatting helpers
│  └─ supabase/                    Browser / server / middleware Supabase clients
├─ supabase/
│  ├─ schema.sql                   Full DB schema, triggers, flat RLS policies, storage buckets
│  ├─ seed.sql                     Sample display names, ~28 tasks, comments, templates
│  └─ SETUP.md                     Step-by-step Supabase project setup
├─ middleware.ts                   Anonymous sign-in + name-prompt gate
└─ .env.example
```

## Features implemented

- **Dashboard:** Today's Tasks, Overdue, Due This Week, Completed, High Priority, Upcoming Meetings, Production Follow-up, Customer Projects — each a linked summary card, plus pie charts (department/status/priority) and bar charts (completed vs overdue, weekly trend).
- **Calendar:** Day, Week, Month, and Agenda views; click any date/slot to open the task creation modal pre-filled with that date; native HTML5 drag-and-drop to reschedule tasks with optimistic UI updates.
- **Tasks:** every field in the spec — title, description, department, category, owner, assignees, start/due date & time, priority, status, progress %, estimated hours, attachments, notes, location, repeat schedule, reminders (offset + channel), tags, color label, plus a checklist sub-editor.
- **Search & filters:** by task name, owner, department, category, status, priority, and date range.
- **Reports:** Completed / Late / Overdue / Department Performance / Monthly Summary / Employee Performance, each exportable to CSV, Excel, and PDF.
- **No login:** every visitor is silently signed in anonymously (`supabase.auth.signInAnonymously()`, triggered from `lib/supabase/middleware.ts` on first request) with an auto-generated display name — no prompt, no gate. Anyone can rename themselves any time via the sidebar's "Change name" link (`/welcome`), which is credited on tasks they create/edit going forward. No roles, no departments-as-permissions — RLS is flat "any signed-in visitor" access.
- **EN/TH language toggle:** `lib/i18n.ts` holds the prototype's English/Thai copy; switch via the globe icon in the topbar or the name-entry screen. Preference is saved to `localStorage`.
- **Extras:** recurring tasks (repeat schedule field), task templates table, checklists, comments with @mention storage, activity history (auto-logged via DB triggers), file attachments via Supabase Storage, dark/light mode, responsive layout, Cmd/Ctrl+K quick search, Quick Add Task.

### Noted as follow-up work (not fully wired in this pass)

- Google Calendar / Outlook Calendar two-way sync (would need a background job + real OAuth scopes, which don't fit the no-login model as-is — the `repeat_schedule` and `reminders` data model is ready for this if accounts come back later).
- Full offline support (would need a service worker + local cache layer, e.g. via `next-pwa`).
- Push notifications are stored in the `notifications` table and read in the topbar bell, but no browser push/service worker is wired up yet — email reminders would need a scheduled Supabase Edge Function reading `tasks.reminders`, which isn't included here.
- Access control of any kind (who can see/edit what) — this build deliberately has none; revisit if the link ever needs to be shared beyond a fully-trusted group.

## Getting started

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Create a Supabase project** and follow **`supabase/SETUP.md`** to run `schema.sql`, enable **Anonymous sign-ins** (Authentication → Sign In / Providers — off by default, required), and optionally run `seed.sql`.
3. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   # fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
   # NEXT_PUBLIC_SITE_URL
   ```
4. **Run locally**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 — you'll land straight on `/dashboard`, no prompt.

### Sample data

`supabase/seed.sql` seeds ~11 demo display names (fixed UUIDs, not real sessions — just names shown as owners/assignees) and ~28 tasks covering all departments, categories, statuses, and priorities (including overdue, due-today, due-this-week, and completed examples) so the dashboard and calendar aren't empty on first run.

## Deployment (Vercel)

1. Push this project to a Git repository.
2. In Vercel, **Import Project** from that repo.
3. Add the same 3 environment variables from `.env.example` under Project Settings → Environment Variables (set `NEXT_PUBLIC_SITE_URL` to your production URL, e.g. `https://factory-task-calendar.vercel.app`).
4. Deploy. Vercel will run `npm run build` automatically.
5. **Only share the production URL with people you trust with full read/write access** — there is no login wall to stop anyone else who gets the link.

## Notes on production-readiness

- RLS is intentionally flat (`using (true)`) for tasks/comments/attachments — every signed-in visitor (anonymous sessions included) can do everything. The only thing RLS still blocks is a request with no session at all.
- API routes use the request-scoped Supabase server client so every query still runs through RLS (the service-role client isn't used anywhere in this build).
- Run `npm run type-check` and `npm run lint` before deploying.
