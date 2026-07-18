-- ============================================================================
-- Factory Task Calendar — Supabase PostgreSQL Schema
-- ============================================================================
-- This file is idempotent-ish (uses IF NOT EXISTS / OR REPLACE / DO blocks
-- where practical) so it can be re-run safely during setup. Run this in the
-- Supabase SQL Editor for a fresh project BEFORE running seed.sql.
--
-- No login/passwords: every visitor is signed in anonymously
-- (supabase.auth.signInAnonymously()) and picks a display name once, which is
-- stored in profiles.full_name. There are no roles/departments/permissions —
-- anyone with the link can view, create, edit, and delete anything.
--
-- Sections:
--   1. Extensions
--   2. profiles
--   3. tasks
--   4. task_comments
--   5. task_attachments
--   6. task_activity_log (+ triggers that populate it)
--   7. task_templates
--   8. notifications
--   9. Indexes
--  10. Row Level Security (RLS) — flat "any signed-in visitor" access
--  11. Storage buckets + storage.objects policies
--  12. Realtime publication
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 1. EXTENSIONS
-- ----------------------------------------------------------------------------
create extension if not exists "pgcrypto"; -- gen_random_uuid()


-- ----------------------------------------------------------------------------
-- 2. PROFILES
-- ----------------------------------------------------------------------------
-- Mirrors auth.users 1:1. Row is auto-created by the handle_new_user trigger
-- below whenever a new (anonymous) auth user is created. full_name starts as
-- a placeholder and is set by the app right after sign-in from the visitor's
-- typed display name.

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text not null default 'New User',
  avatar_url   text,
  created_at   timestamptz not null default now()
);

comment on table public.profiles is 'One row per (anonymous) auth.users session; holds only the display name a visitor typed in.';

-- Auto-provision a profile row whenever a new Supabase auth user is created
-- (anonymous sign-in on first visit).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- No name-entry step: give every visitor an auto-generated, distinct-enough
  -- default label (e.g. "Visitor a1b2") so owner/assignee pickers aren't a
  -- wall of identical entries. They can still rename themselves any time via
  -- the sidebar's "Change name" link — this default is never enforced.
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      'Visitor ' || substr(replace(new.id::text, '-', ''), 1, 4)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ----------------------------------------------------------------------------
-- 3. TASKS
-- ----------------------------------------------------------------------------
create table if not exists public.tasks (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  description       text,
  department        text not null
                      check (department in ('Production', 'QC', 'Warehouse', 'Purchasing', 'Maintenance', 'HR', 'Finance', 'Sales', 'Marketing', 'Management', 'R&D')),
  category          text not null
                      check (category in ('Meeting', 'Audit', 'Customer', 'Supplier', 'Production', 'Shipment', 'Training', 'Maintenance', 'Document', 'Purchase Order', 'Complaint', 'CAPA', 'Project')),
  owner             text,
  assigned_to       text[] not null default '{}',
  start_date        date not null,
  due_date          date not null,
  due_time          time,
  priority          text not null default 'Medium'
                      check (priority in ('Critical', 'High', 'Medium', 'Low')),
  status            text not null default 'Not Started'
                      check (status in ('Not Started', 'In Progress', 'Waiting', 'Completed', 'Cancelled', 'Delayed')),
  progress          smallint not null default 0 check (progress between 0 and 100),
  estimated_hours   numeric,
  location          text,
  repeat_schedule   text not null default 'None'
                      check (repeat_schedule in ('None', 'Daily', 'Weekly', 'Biweekly', 'Monthly', 'Quarterly', 'Yearly')),
  reminders         jsonb not null default '[]', -- [{minutes_before, channel}]
  checklist         jsonb not null default '[]', -- [{id, label, done}]
  is_meeting        boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid references public.profiles (id) on delete set null
);

comment on table public.tasks is 'Core work item: task, meeting, audit, shipment, etc. tracked on the factory calendar. department/category are just organizational tags here — not permission scopes. owner/assigned_to are plain display-name text, not account references — anyone can type any name, no login required to be assigned a task.';

-- Migrate a pre-existing tasks table (created before owner/assigned_to were
-- freed from the profiles table) to the free-text model. Safe to re-run.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tasks' and column_name = 'owner_id'
  ) then
    alter table public.tasks drop constraint if exists tasks_owner_id_fkey;
    alter table public.tasks alter column owner_id drop not null;
    -- Resolve each old profile reference to its display name (not the raw
    -- uuid) so existing tasks keep a readable owner after the free-text move.
    alter table public.tasks alter column owner_id type text
      using (select p.full_name from public.profiles p where p.id = owner_id);
    alter table public.tasks rename column owner_id to owner;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'tasks' and column_name = 'assigned_to' and udt_name = '_uuid'
  ) then
    alter table public.tasks alter column assigned_to type text[]
      using (
        select coalesce(array_agg(p.full_name order by u.ord), '{}')
        from unnest(assigned_to) with ordinality as u(uid, ord)
        left join public.profiles p on p.id = u.uid
      );
  end if;
end $$;

-- Notes, Color Label, and Tags were dropped from the task form — remove the
-- now-unused columns from a pre-existing tasks table. Safe to re-run.
alter table public.tasks drop column if exists notes;
alter table public.tasks drop column if exists tags;
alter table public.tasks drop column if exists color_label;

-- keep updated_at current on every UPDATE
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute procedure public.set_updated_at();


-- ----------------------------------------------------------------------------
-- 4. TASK COMMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.task_comments (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references public.tasks (id) on delete cascade,
  author_id   uuid references public.profiles (id) on delete set null,
  body        text not null,
  mentions    uuid[] not null default '{}',
  created_at  timestamptz not null default now()
);

comment on table public.task_comments is 'Threaded comments on a task, supports @mentions (profile ids in mentions[]).';


-- ----------------------------------------------------------------------------
-- 5. TASK ATTACHMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.task_attachments (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null references public.tasks (id) on delete cascade,
  file_name     text not null,
  file_path     text not null, -- storage object path within 'task-attachments' bucket
  file_size     bigint not null default 0,
  content_type  text,
  uploaded_at   timestamptz not null default now(),
  uploaded_by   uuid references public.profiles (id) on delete set null
);

comment on table public.task_attachments is 'Metadata for files stored in the task-attachments storage bucket.';


-- ----------------------------------------------------------------------------
-- 6. TASK ACTIVITY LOG (+ triggers)
-- ----------------------------------------------------------------------------
create table if not exists public.task_activity_log (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references public.tasks (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  detail      text,
  created_at  timestamptz not null default now()
);

comment on table public.task_activity_log is 'Audit trail of task lifecycle events: created, status/progress changes, comments, etc.';

-- Log task creation + meaningful field changes (status, progress, due_date,
-- assignment, priority). Uses auth.uid() as the actor when available so the
-- log reflects who actually performed the change through the app.
create or replace function public.log_task_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.task_activity_log (task_id, actor_id, action, detail)
    values (new.id, coalesce(actor, new.created_by), 'created', 'Task "' || new.title || '" created');
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      insert into public.task_activity_log (task_id, actor_id, action, detail)
      values (new.id, actor, 'status_changed', old.status || ' -> ' || new.status);
    end if;

    if new.progress is distinct from old.progress then
      insert into public.task_activity_log (task_id, actor_id, action, detail)
      values (new.id, actor, 'progress_changed', old.progress::text || '% -> ' || new.progress::text || '%');
    end if;

    if new.due_date is distinct from old.due_date then
      insert into public.task_activity_log (task_id, actor_id, action, detail)
      values (new.id, actor, 'due_date_changed', old.due_date::text || ' -> ' || new.due_date::text);
    end if;

    if new.assigned_to is distinct from old.assigned_to then
      insert into public.task_activity_log (task_id, actor_id, action, detail)
      values (new.id, actor, 'reassigned', 'Assignees updated');
    end if;

    if new.priority is distinct from old.priority then
      insert into public.task_activity_log (task_id, actor_id, action, detail)
      values (new.id, actor, 'priority_changed', old.priority || ' -> ' || new.priority);
    end if;

    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists tasks_log_activity on public.tasks;
create trigger tasks_log_activity
  after insert or update on public.tasks
  for each row execute procedure public.log_task_activity();

-- Log new comments as activity too.
create or replace function public.log_comment_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.task_activity_log (task_id, actor_id, action, detail)
  values (new.task_id, new.author_id, 'comment_added', left(new.body, 140));
  return new;
end;
$$;

drop trigger if exists comments_log_activity on public.task_comments;
create trigger comments_log_activity
  after insert on public.task_comments
  for each row execute procedure public.log_comment_activity();


-- ----------------------------------------------------------------------------
-- 7. TASK TEMPLATES
-- ----------------------------------------------------------------------------
create table if not exists public.task_templates (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  department        text
                      check (department in ('Production', 'QC', 'Warehouse', 'Purchasing', 'Maintenance', 'HR', 'Finance', 'Sales', 'Marketing', 'Management', 'R&D')),
  category          text
                      check (category in ('Meeting', 'Audit', 'Customer', 'Supplier', 'Production', 'Shipment', 'Training', 'Maintenance', 'Document', 'Purchase Order', 'Complaint', 'CAPA', 'Project')),
  title             text not null,
  description       text,
  checklist         jsonb not null default '[]',
  estimated_hours   numeric,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now()
);

comment on table public.task_templates is 'Reusable task blueprints (e.g. "Monthly Internal Audit") that pre-fill the new-task form.';


-- ----------------------------------------------------------------------------
-- 8. NOTIFICATIONS
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  task_id     uuid references public.tasks (id) on delete cascade,
  type        text not null, -- e.g. 'reminder', 'mention', 'assignment', 'status_change'
  message     text not null,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

comment on table public.notifications is 'Per-visitor notification feed backing in-app reminders and @mentions.';


-- ----------------------------------------------------------------------------
-- 9. INDEXES
-- ----------------------------------------------------------------------------
create index if not exists idx_tasks_due_date    on public.tasks (due_date);
create index if not exists idx_tasks_status       on public.tasks (status);
create index if not exists idx_tasks_department   on public.tasks (department);
drop index if exists idx_tasks_owner_id;
create index if not exists idx_tasks_owner        on public.tasks (owner);
create index if not exists idx_tasks_assigned_to  on public.tasks using gin (assigned_to);
drop index if exists idx_tasks_tags;

create index if not exists idx_task_comments_task_id      on public.task_comments (task_id);
create index if not exists idx_task_attachments_task_id   on public.task_attachments (task_id);
create index if not exists idx_task_activity_log_task_id  on public.task_activity_log (task_id);
create index if not exists idx_notifications_user_id      on public.notifications (user_id);


-- ----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
-- No roles, no departments-as-permissions, no owner-only restrictions: every
-- signed-in visitor (anonymous sessions included — Supabase's anonymous auth
-- issues a real JWT with role "authenticated") can read and write everything.
-- The only thing RLS still protects is "you must at least be a visitor who
-- has gone through the anonymous sign-in" — i.e. it blocks the `anon` role
-- (no session at all), not individual visitors from each other.

-- ---- profiles -------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_update_self_or_manager" on public.profiles;
drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

-- ---- tasks ------------------------------------------------------------
alter table public.tasks enable row level security;

drop policy if exists "tasks_select_all_authenticated" on public.tasks;
create policy "tasks_select_all_authenticated"
  on public.tasks for select
  to authenticated
  using (true);

drop policy if exists "tasks_insert_authenticated" on public.tasks;
create policy "tasks_insert_authenticated"
  on public.tasks for insert
  to authenticated
  with check (auth.uid() is not null);

drop policy if exists "tasks_update_managed" on public.tasks;
drop policy if exists "tasks_update_authenticated" on public.tasks;
create policy "tasks_update_authenticated"
  on public.tasks for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "tasks_delete_managed" on public.tasks;
drop policy if exists "tasks_delete_authenticated" on public.tasks;
create policy "tasks_delete_authenticated"
  on public.tasks for delete
  to authenticated
  using (true);

-- ---- task_comments ------------------------------------------------------
alter table public.task_comments enable row level security;

drop policy if exists "comments_select_authenticated" on public.task_comments;
create policy "comments_select_authenticated"
  on public.task_comments for select
  to authenticated
  using (true);

drop policy if exists "comments_insert_authenticated" on public.task_comments;
create policy "comments_insert_authenticated"
  on public.task_comments for insert
  to authenticated
  with check (auth.uid() is not null and author_id = auth.uid());

drop policy if exists "comments_update_own_or_managed" on public.task_comments;
drop policy if exists "comments_update_authenticated" on public.task_comments;
create policy "comments_update_authenticated"
  on public.task_comments for update
  to authenticated
  using (true);

drop policy if exists "comments_delete_own_or_managed" on public.task_comments;
drop policy if exists "comments_delete_authenticated" on public.task_comments;
create policy "comments_delete_authenticated"
  on public.task_comments for delete
  to authenticated
  using (true);

-- ---- task_attachments ---------------------------------------------------
alter table public.task_attachments enable row level security;

drop policy if exists "attachments_select_authenticated" on public.task_attachments;
create policy "attachments_select_authenticated"
  on public.task_attachments for select
  to authenticated
  using (true);

drop policy if exists "attachments_insert_authenticated" on public.task_attachments;
create policy "attachments_insert_authenticated"
  on public.task_attachments for insert
  to authenticated
  with check (auth.uid() is not null);

drop policy if exists "attachments_delete_managed" on public.task_attachments;
drop policy if exists "attachments_delete_authenticated" on public.task_attachments;
create policy "attachments_delete_authenticated"
  on public.task_attachments for delete
  to authenticated
  using (true);

-- ---- task_activity_log ---------------------------------------------------
alter table public.task_activity_log enable row level security;

drop policy if exists "activity_select_authenticated" on public.task_activity_log;
create policy "activity_select_authenticated"
  on public.task_activity_log for select
  to authenticated
  using (true);

-- inserts happen only via SECURITY DEFINER triggers; no direct insert policy
-- needed for normal visitors (RLS blocks any client-side insert attempt).

-- ---- task_templates -------------------------------------------------------
alter table public.task_templates enable row level security;

drop policy if exists "templates_select_authenticated" on public.task_templates;
create policy "templates_select_authenticated"
  on public.task_templates for select
  to authenticated
  using (true);

drop policy if exists "templates_write_managers" on public.task_templates;
drop policy if exists "templates_write_authenticated" on public.task_templates;
create policy "templates_write_authenticated"
  on public.task_templates for all
  to authenticated
  using (true)
  with check (true);

-- ---- notifications ---------------------------------------------------------
-- Still per-visitor (each anonymous session has its own id) — no reason for
-- one visitor's browser to see another's notification feed.
alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "notifications_insert_system" on public.notifications;
create policy "notifications_insert_system"
  on public.notifications for insert
  to authenticated
  with check (true); -- app inserts notifications for other visitors (e.g. assignment)

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete
  to authenticated
  using (user_id = auth.uid());


-- ----------------------------------------------------------------------------
-- 11. STORAGE BUCKETS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('task-attachments', 'task-attachments', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- task-attachments: any signed-in visitor can upload/read/delete.
drop policy if exists "task_attachments_read" on storage.objects;
create policy "task_attachments_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'task-attachments');

drop policy if exists "task_attachments_insert" on storage.objects;
create policy "task_attachments_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'task-attachments');

drop policy if exists "task_attachments_delete" on storage.objects;
create policy "task_attachments_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'task-attachments');

-- avatars: public read; a visitor may only write to a path prefixed with
-- their own session id, e.g. avatars/<uid>/photo.png
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "avatars_owner_write" on storage.objects;
create policy "avatars_owner_write"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_owner_update" on storage.objects;
create policy "avatars_owner_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_owner_delete" on storage.objects;
create policy "avatars_owner_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);


-- ----------------------------------------------------------------------------
-- 12. REALTIME
-- ----------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.tasks;
  exception when duplicate_object then
    null;
  end;

  begin
    alter publication supabase_realtime add table public.task_comments;
  exception when duplicate_object then
    null;
  end;

  begin
    alter publication supabase_realtime add table public.notifications;
  exception when duplicate_object then
    null;
  end;
end $$;

-- ----------------------------------------------------------------------------
-- 13. RELOAD POSTGREST SCHEMA CACHE
-- ----------------------------------------------------------------------------
-- PostgREST caches the table/column list and doesn't notice DDL changes (like
-- the owner_id -> owner migration above) made via the SQL Editor until it
-- reloads. Without this, API calls can fail with "Could not find the 'owner'
-- column of 'tasks' in the schema cache" even though the column exists.
notify pgrst, 'reload schema';

-- ============================================================================
-- End of schema.sql
-- ============================================================================
