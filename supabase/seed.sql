-- ============================================================================
-- Factory Task Calendar — Sample / Demo Seed Data
-- ============================================================================
-- HOW TO USE THIS FILE
-- ----------------------------------------------------------------------------
-- profiles.id is a foreign key to auth.users(id), so you cannot simply INSERT
-- arbitrary rows into public.profiles — the auth user must exist first, and
-- Supabase doesn't allow inserting auth.users rows via a plain SQL INSERT.
-- This demo data uses FIXED uuids (00000000-0000-0000-0000-00000000000X) so
-- the tasks/comments below can reference them deterministically. Since there
-- are no real logins to preserve in this no-auth build, we just temporarily
-- drop the profiles_id_fkey constraint, insert the demo rows, and restore it.
-- These demo "people" are just display names on sample tasks — nobody signs
-- in as them (there's no sign-in step to impersonate).
-- ----------------------------------------------------------------------------

alter table public.profiles drop constraint if exists profiles_id_fkey;

insert into public.profiles (id, full_name, avatar_url, created_at) values
  ('00000000-0000-0000-0000-000000000001', 'Somchai Suksawat',      null, now() - interval '400 days'),
  ('00000000-0000-0000-0000-000000000002', 'Malee Wattana',         null, now() - interval '380 days'),
  ('00000000-0000-0000-0000-000000000003', 'Kittipong Rattanakorn', null, now() - interval '300 days'),
  ('00000000-0000-0000-0000-000000000004', 'Nid Charoensuk',        null, now() - interval '290 days'),
  ('00000000-0000-0000-0000-000000000005', 'Anong Phetcharat',      null, now() - interval '260 days'),
  ('00000000-0000-0000-0000-000000000006', 'Prasert Boonmee',       null, now() - interval '250 days'),
  ('00000000-0000-0000-0000-000000000007', 'Siriporn Jaidee',       null, now() - interval '200 days'),
  ('00000000-0000-0000-0000-000000000008', 'Thanapon Wongsakul',    null, now() - interval '190 days'),
  ('00000000-0000-0000-0000-000000000009', 'Ratana Srisuk',         null, now() - interval '150 days'),
  ('00000000-0000-0000-0000-000000000010', 'Wichai Anantasin',      null, now() - interval '120 days'),
  ('00000000-0000-0000-0000-000000000011', 'Sawat Pattanapong',     null, now() - interval '410 days')
on conflict (id) do update set
  full_name = excluded.full_name;

-- Restore the FK for data integrity going forward. New anonymous visitors
-- still work fine because handle_new_user() inserts using the real
-- auth.users.id created by supabase.auth.signInAnonymously().
alter table public.profiles
  add constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade;

-- ----------------------------------------------------------------------------
-- TASKS
-- ----------------------------------------------------------------------------
-- Reference dates are relative to CURRENT_DATE so "overdue / due today / due
-- this week" always look right no matter when this script is run.

insert into public.tasks (
  id, title, description, department, category, owner_id, assigned_to,
  start_date, due_date, due_time, priority, status, progress,
  estimated_hours, notes, location, repeat_schedule, reminders, tags,
  color_label, checklist, is_meeting, created_by
) values
-- Overdue tasks
('10000000-0000-0000-0000-000000000001', 'Monthly Cold Storage Calibration', 'Calibrate all cold storage thermometers and log readings.', 'Maintenance', 'Maintenance', '00000000-0000-0000-0000-000000000006', array['00000000-0000-0000-0000-000000000006']::uuid[],
  current_date - 10, current_date - 3, '09:00', 'High', 'In Progress', 40, 4, 'Vendor calibration kit on order.', 'Cold Storage Bay 2', 'Monthly', '[{"minutes_before":1440,"channel":"email"}]', array['calibration','cold-chain'], '#F97316', '[{"id":"c1","label":"Check Bay 1 sensors","done":true},{"id":"c2","label":"Check Bay 2 sensors","done":false},{"id":"c3","label":"Submit report","done":false}]', false, '00000000-0000-0000-0000-000000000006'),

('10000000-0000-0000-0000-000000000002', 'Supplier Invoice Reconciliation - March', 'Reconcile all March supplier invoices against PO records.', 'Finance', 'Document', '00000000-0000-0000-0000-000000000007', array['00000000-0000-0000-0000-000000000007']::uuid[],
  current_date - 15, current_date - 5, '17:00', 'Medium', 'Delayed', 55, 6, 'Waiting on two supplier statements.', 'Finance Office', 'None', '[]', array['finance','reconciliation'], '#F59E0B', '[]', false, '00000000-0000-0000-0000-000000000007'),

('10000000-0000-0000-0000-000000000003', 'Customer Complaint CAPA - Frozen Loin Discoloration', 'Root cause analysis and corrective action for customer complaint #4821.', 'QC', 'CAPA', '00000000-0000-0000-0000-000000000004', array['00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000008']::uuid[],
  current_date - 20, current_date - 2, '12:00', 'Critical', 'In Progress', 70, 12, 'Customer expects response by end of week.', 'QC Lab', 'None', '[{"minutes_before":60,"channel":"push"}]', array['capa','customer','urgent'], '#EF4444', '[{"id":"c1","label":"Collect samples","done":true},{"id":"c2","label":"Root cause report","done":true},{"id":"c3","label":"Corrective action plan","done":false},{"id":"c4","label":"Customer response letter","done":false}]', false, '00000000-0000-0000-0000-000000000004'),

('10000000-0000-0000-0000-000000000004', 'Forklift Annual Safety Inspection', 'Annual statutory inspection of all warehouse forklifts.', 'Warehouse', 'Maintenance', '00000000-0000-0000-0000-000000000005', array['00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000006']::uuid[],
  current_date - 12, current_date - 1, null, 'High', 'Not Started', 0, 5, 'Inspector rescheduled twice already.', 'Warehouse Dock', 'Yearly', '[]', array['safety','warehouse'], '#EF4444', '[]', false, '00000000-0000-0000-0000-000000000005'),

-- Due today
('10000000-0000-0000-0000-000000000005', 'Daily Production Line Handover Meeting', 'Shift handover and production status sync.', 'Production', 'Meeting', '00000000-0000-0000-0000-000000000003', array['00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000008']::uuid[],
  current_date, current_date, '08:00', 'Medium', 'Not Started', 0, 1, null, 'Production Meeting Room', 'Daily', '[{"minutes_before":15,"channel":"push"}]', array['meeting','production'], '#3B82F6', '[]', true, '00000000-0000-0000-0000-000000000003'),

('10000000-0000-0000-0000-000000000006', 'Tuna Loin Shipment - Container TCLU4471820', 'Prepare export documents and load container for Japan shipment.', 'Warehouse', 'Shipment', '00000000-0000-0000-0000-000000000005', array['00000000-0000-0000-0000-000000000005']::uuid[],
  current_date - 2, current_date, '14:00', 'Critical', 'In Progress', 60, 8, 'Health certificate pending from QC.', 'Warehouse Dock 3', 'None', '[{"minutes_before":180,"channel":"email"},{"minutes_before":60,"channel":"push"}]', array['shipment','export','japan'], '#EF4444', '[{"id":"c1","label":"Pack container","done":true},{"id":"c2","label":"Health certificate","done":false},{"id":"c3","label":"Bill of lading","done":false}]', false, '00000000-0000-0000-0000-000000000005'),

('10000000-0000-0000-0000-000000000007', 'New Supplier Onboarding - Pacific Cold Chain Ltd', 'Vendor qualification and onboarding for new raw material supplier.', 'Purchasing', 'Supplier', '00000000-0000-0000-0000-000000000007', array['00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000004']::uuid[],
  current_date - 5, current_date, null, 'Medium', 'In Progress', 45, 6, null, 'Purchasing Office', 'None', '[]', array['supplier','onboarding'], '#F59E0B', '[{"id":"c1","label":"Vendor questionnaire","done":true},{"id":"c2","label":"Site audit","done":false},{"id":"c3","label":"Contract signing","done":false}]', false, '00000000-0000-0000-0000-000000000007'),

-- Due this week
('10000000-0000-0000-0000-000000000008', 'Internal Quality Audit - Sanitation SOPs', 'Quarterly internal audit of sanitation standard operating procedures.', 'QC', 'Audit', '00000000-0000-0000-0000-000000000004', array['00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000008']::uuid[],
  current_date, current_date + 3, '10:00', 'High', 'Not Started', 0, 8, null, 'Production Floor', 'Quarterly', '[{"minutes_before":1440,"channel":"email"}]', array['audit','sanitation'], '#F97316', '[{"id":"c1","label":"Review SOP docs","done":false},{"id":"c2","label":"Floor walkthrough","done":false},{"id":"c3","label":"Audit report","done":false}]', false, '00000000-0000-0000-0000-000000000004'),

('10000000-0000-0000-0000-000000000009', 'Customer QBR - Ocean Fresh Distributors', 'Quarterly business review call with key customer.', 'Sales', 'Customer', '00000000-0000-0000-0000-000000000009', array['00000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-000000000002']::uuid[],
  current_date + 1, current_date + 4, '13:30', 'High', 'Not Started', 0, 2, 'Prepare Q2 performance deck.', 'Video Call', 'None', '[{"minutes_before":30,"channel":"push"}]', array['customer','qbr'], '#3B82F6', '[]', true, '00000000-0000-0000-0000-000000000009'),

('10000000-0000-0000-0000-000000000010', 'Production Follow-Up: Line 2 Yield Variance', 'Investigate and report on yield variance on Line 2 for last week.', 'Production', 'Production', '00000000-0000-0000-0000-000000000003', array['00000000-0000-0000-0000-000000000003']::uuid[],
  current_date - 1, current_date + 2, null, 'Medium', 'In Progress', 30, 4, null, 'Production Floor', 'None', '[]', array['production','yield'], '#3B82F6', '[]', false, '00000000-0000-0000-0000-000000000003'),

('10000000-0000-0000-0000-000000000011', 'Forklift Operator Refresher Training', 'Mandatory refresher training for certified forklift operators.', 'Warehouse', 'Training', '00000000-0000-0000-0000-000000000005', array['00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000006']::uuid[],
  current_date, current_date + 5, '09:00', 'Medium', 'Not Started', 0, 3, null, 'Training Room B', 'None', '[]', array['training','safety'], '#22C55E', '[]', true, '00000000-0000-0000-0000-000000000005'),

('10000000-0000-0000-0000-000000000012', 'Monthly Internal Audit - Finance Controls', 'Standard monthly finance controls internal audit.', 'Finance', 'Audit', '00000000-0000-0000-0000-000000000007', array['00000000-0000-0000-0000-000000000007']::uuid[],
  current_date, current_date + 6, null, 'Medium', 'Not Started', 0, 5, null, 'Finance Office', 'Monthly', '[]', array['audit','finance'], '#F97316', '[]', false, '00000000-0000-0000-0000-000000000007'),

('10000000-0000-0000-0000-000000000013', 'Purchase Order Approval - Packaging Materials Q2', 'Review and approve Q2 packaging materials purchase order.', 'Purchasing', 'Purchase Order', '00000000-0000-0000-0000-000000000007', array['00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000002']::uuid[],
  current_date + 1, current_date + 3, null, 'High', 'Waiting', 20, 2, 'Awaiting Plant Manager sign-off.', 'Purchasing Office', 'None', '[]', array['purchase-order'], '#6B7280', '[]', false, '00000000-0000-0000-0000-000000000007'),

-- Completed tasks
('10000000-0000-0000-0000-000000000014', 'HR Onboarding - New QC Technician', 'Onboarding paperwork and orientation for new hire.', 'HR', 'Document', '00000000-0000-0000-0000-000000000010', array['00000000-0000-0000-0000-000000000010']::uuid[],
  current_date - 20, current_date - 14, null, 'Low', 'Completed', 100, 3, null, 'HR Office', 'None', '[]', array['hr','onboarding'], '#22C55E', '[{"id":"c1","label":"Contract signed","done":true},{"id":"c2","label":"ID badge issued","done":true}]', false, '00000000-0000-0000-0000-000000000010'),

('10000000-0000-0000-0000-000000000015', 'Weekly Sanitation Deep Clean - Freezer Room', 'Deep clean and disinfect freezer room per schedule.', 'QC', 'Maintenance', '00000000-0000-0000-0000-000000000008', array['00000000-0000-0000-0000-000000000008']::uuid[],
  current_date - 8, current_date - 7, null, 'Medium', 'Completed', 100, 4, null, 'Freezer Room A', 'Weekly', '[]', array['sanitation'], '#22C55E', '[]', false, '00000000-0000-0000-0000-000000000008'),

('10000000-0000-0000-0000-000000000016', 'Customer Project: Ocean Fresh Private Label Launch', 'Coordinate private label packaging launch for key account.', 'Sales', 'Customer', '00000000-0000-0000-0000-000000000009', array['00000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-000000000003']::uuid[],
  current_date - 30, current_date - 10, null, 'High', 'Completed', 100, 20, 'Successfully launched, customer very satisfied.', 'Sales Office', 'None', '[]', array['customer','project','launch'], '#22C55E', '[{"id":"c1","label":"Packaging design approved","done":true},{"id":"c2","label":"First production run","done":true},{"id":"c3","label":"Customer sign-off","done":true}]', false, '00000000-0000-0000-0000-000000000009'),

('10000000-0000-0000-0000-000000000017', 'Equipment Preventive Maintenance - Blast Freezer 1', 'Scheduled preventive maintenance on blast freezer unit 1.', 'Maintenance', 'Maintenance', '00000000-0000-0000-0000-000000000006', array['00000000-0000-0000-0000-000000000006']::uuid[],
  current_date - 6, current_date - 4, null, 'Medium', 'Completed', 100, 3, null, 'Blast Freezer Room', 'Quarterly', '[]', array['maintenance','preventive'], '#22C55E', '[]', false, '00000000-0000-0000-0000-000000000006'),

('10000000-0000-0000-0000-000000000018', 'Monthly Payroll Processing', 'Process monthly payroll for all plant employees.', 'Finance', 'Document', '00000000-0000-0000-0000-000000000007', array['00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000010']::uuid[],
  current_date - 5, current_date - 3, null, 'High', 'Completed', 100, 6, null, 'Finance Office', 'Monthly', '[]', array['payroll','finance'], '#22C55E', '[]', false, '00000000-0000-0000-0000-000000000007'),

-- High priority meetings
('10000000-0000-0000-0000-000000000019', 'Executive Production Planning Meeting', 'Weekly executive review of production schedule and capacity.', 'Management', 'Meeting', '00000000-0000-0000-0000-000000000002', array['00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001']::uuid[],
  current_date + 2, current_date + 2, '11:00', 'Critical', 'Not Started', 0, 2, null, 'Executive Boardroom', 'Weekly', '[{"minutes_before":30,"channel":"push"},{"minutes_before":1440,"channel":"email"}]', array['meeting','executive'], '#EF4444', '[]', true, '00000000-0000-0000-0000-000000000002'),

('10000000-0000-0000-0000-000000000020', 'Emergency Cold Chain Failure Response Drill', 'Simulated drill for cold chain failure emergency response.', 'Management', 'Meeting', '00000000-0000-0000-0000-000000000001', array['00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000004']::uuid[],
  current_date + 7, current_date + 7, '15:00', 'Critical', 'Not Started', 0, 3, null, 'Main Plant Floor', 'None', '[{"minutes_before":60,"channel":"push"}]', array['meeting','safety','drill'], '#EF4444', '[]', true, '00000000-0000-0000-0000-000000000001'),

-- Customer category tasks
('10000000-0000-0000-0000-000000000021', 'Customer Project: Nordic Seafoods Contract Renewal', 'Negotiate and finalize annual supply contract renewal.', 'Sales', 'Customer', '00000000-0000-0000-0000-000000000009', array['00000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-000000000002']::uuid[],
  current_date - 3, current_date + 10, null, 'High', 'In Progress', 35, 15, null, 'Sales Office', 'None', '[]', array['customer','contract'], '#3B82F6', '[]', false, '00000000-0000-0000-0000-000000000009'),

('10000000-0000-0000-0000-000000000022', 'Customer Complaint Investigation - Short Weight Shipment', 'Investigate customer complaint regarding underweight cartons.', 'QC', 'Complaint', '00000000-0000-0000-0000-000000000004', array['00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000005']::uuid[],
  current_date - 1, current_date + 4, null, 'High', 'In Progress', 25, 5, null, 'QC Lab', 'None', '[]', array['complaint','customer'], '#F97316', '[]', false, '00000000-0000-0000-0000-000000000004'),

-- Production follow-up tasks
('10000000-0000-0000-0000-000000000023', 'Production Follow-Up: Packaging Line Downtime Report', 'Compile downtime report for packaging line 3 last week.', 'Production', 'Production', '00000000-0000-0000-0000-000000000003', array['00000000-0000-0000-0000-000000000003']::uuid[],
  current_date - 2, current_date + 1, null, 'Medium', 'In Progress', 50, 3, null, 'Production Office', 'None', '[]', array['production','downtime'], '#3B82F6', '[]', false, '00000000-0000-0000-0000-000000000003'),

('10000000-0000-0000-0000-000000000024', 'Production Follow-Up: Raw Material Yield Improvement', 'Track improvements from new filleting technique trial.', 'Production', 'Production', '00000000-0000-0000-0000-000000000003', array['00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000008']::uuid[],
  current_date + 1, current_date + 14, null, 'Medium', 'Not Started', 0, 10, null, 'Production Floor', 'None', '[]', array['production','yield','trial'], '#3B82F6', '[]', false, '00000000-0000-0000-0000-000000000003'),

-- Additional variety across departments/statuses
('10000000-0000-0000-0000-000000000025', 'Marketing Campaign: Frozen Tuna Export Brochure', 'Design and print updated export product brochure.', 'Marketing', 'Project', '00000000-0000-0000-0000-000000000009', array['00000000-0000-0000-0000-000000000009']::uuid[],
  current_date - 4, current_date + 8, null, 'Low', 'In Progress', 20, 6, null, 'Marketing Office', 'None', '[]', array['marketing','brochure'], '#A855F7', '[]', false, '00000000-0000-0000-0000-000000000009'),

('10000000-0000-0000-0000-000000000026', 'R&D Trial: Extended Shelf Life Packaging', 'Trial new vacuum packaging for extended shelf life.', 'R&D', 'Project', '00000000-0000-0000-0000-000000000004', array['00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000008']::uuid[],
  current_date, current_date + 21, null, 'Medium', 'Not Started', 0, 25, null, 'R&D Lab', 'None', '[]', array['rd','packaging','trial'], '#14B8A6', '[]', false, '00000000-0000-0000-0000-000000000004'),

('10000000-0000-0000-0000-000000000027', 'Cancelled: Trade Show Booth Setup', 'Booth setup for regional seafood trade show (event cancelled).', 'Marketing', 'Project', '00000000-0000-0000-0000-000000000009', array['00000000-0000-0000-0000-000000000009']::uuid[],
  current_date - 10, current_date - 1, null, 'Low', 'Cancelled', 0, 8, 'Event organizer cancelled the show.', 'Convention Center', 'None', '[]', array['marketing','event'], '#6B7280', '[]', false, '00000000-0000-0000-0000-000000000009'),

('10000000-0000-0000-0000-000000000028', 'Warehouse Inventory Cycle Count - Zone C', 'Monthly cycle count of frozen goods inventory zone C.', 'Warehouse', 'Document', '00000000-0000-0000-0000-000000000005', array['00000000-0000-0000-0000-000000000005']::uuid[],
  current_date + 3, current_date + 6, null, 'Medium', 'Not Started', 0, 4, null, 'Warehouse Zone C', 'Monthly', '[]', array['warehouse','inventory'], '#3B82F6', '[]', false, '00000000-0000-0000-0000-000000000005')

on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- TASK COMMENTS
-- ----------------------------------------------------------------------------
insert into public.task_comments (task_id, author_id, body, mentions, created_at) values
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'Root cause traced to a temperature excursion during transit. Drafting corrective action plan now.', array['00000000-0000-0000-0000-000000000008']::uuid[], now() - interval '1 day'),
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000008', 'Agreed, I will update the QC checklist to add a mid-transit temperature check.', array[]::uuid[], now() - interval '20 hours'),
('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000005', 'Health certificate requested from QC, waiting on Nid to sign off.', array['00000000-0000-0000-0000-000000000004']::uuid[], now() - interval '5 hours'),
('10000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000002', 'Let us align on pricing before the next call with Nordic Seafoods.', array['00000000-0000-0000-0000-000000000009']::uuid[], now() - interval '2 days')
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- TASK ACTIVITY LOG (supplemental manual entries; triggers already log
-- created/status/progress changes automatically for the inserts above when
-- run under a session with auth.uid() set — when run via SQL editor as
-- postgres/service role, auth.uid() is null, so we add a few explicit rows
-- here for a richer demo timeline.)
-- ----------------------------------------------------------------------------
insert into public.task_activity_log (task_id, actor_id, action, detail, created_at) values
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'status_changed', 'Not Started -> In Progress', now() - interval '15 days'),
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004', 'progress_changed', '0% -> 70%', now() - interval '1 day'),
('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000005', 'progress_changed', '0% -> 60%', now() - interval '3 hours'),
('10000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000009', 'status_changed', 'In Progress -> Completed', now() - interval '10 days')
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- TASK TEMPLATES
-- ----------------------------------------------------------------------------
insert into public.task_templates (name, department, category, title, description, checklist, estimated_hours, created_by) values
('Monthly Internal Audit', 'QC', 'Audit', 'Monthly Internal Audit', 'Standard monthly internal audit covering sanitation, HACCP records, and traceability.',
  '[{"id":"c1","label":"Review HACCP records","done":false},{"id":"c2","label":"Sanitation walkthrough","done":false},{"id":"c3","label":"Traceability spot-check","done":false},{"id":"c4","label":"File audit report","done":false}]',
  8, '00000000-0000-0000-0000-000000000004'),

('New Supplier Onboarding', 'Purchasing', 'Supplier', 'New Supplier Onboarding', 'Standard vendor qualification workflow for new raw material or packaging suppliers.',
  '[{"id":"c1","label":"Vendor questionnaire","done":false},{"id":"c2","label":"Site audit / documentation review","done":false},{"id":"c3","label":"Sample evaluation","done":false},{"id":"c4","label":"Contract signing","done":false}]',
  6, '00000000-0000-0000-0000-000000000007'),

('Customer Complaint CAPA', 'QC', 'CAPA', 'Customer Complaint CAPA', 'Root cause analysis and corrective/preventive action workflow for customer complaints.',
  '[{"id":"c1","label":"Log complaint details","done":false},{"id":"c2","label":"Collect samples / evidence","done":false},{"id":"c3","label":"Root cause analysis","done":false},{"id":"c4","label":"Corrective action plan","done":false},{"id":"c5","label":"Customer response","done":false},{"id":"c6","label":"Verify effectiveness","done":false}]',
  12, '00000000-0000-0000-0000-000000000004')
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- NOTIFICATIONS (a few sample unread items)
-- ----------------------------------------------------------------------------
insert into public.notifications (user_id, task_id, type, message, read, created_at) values
('00000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000003', 'mention', 'Nid mentioned you on "Customer Complaint CAPA - Frozen Loin Discoloration"', false, now() - interval '1 day'),
('00000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000006', 'mention', 'Anong mentioned you on "Tuna Loin Shipment - Container TCLU4471820"', false, now() - interval '5 hours'),
('00000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000021', 'reminder', '"Customer Project: Nordic Seafoods Contract Renewal" is due in 10 days', false, now() - interval '2 hours'),
('00000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', 'reminder', '"Daily Production Line Handover Meeting" starts in 15 minutes', false, now())
on conflict do nothing;

-- ============================================================================
-- End of seed.sql
-- ============================================================================
