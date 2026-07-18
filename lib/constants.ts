// Central source of truth for enums/lookup data used across the app.
// Keep this in sync with the CHECK constraints in supabase/schema.sql.

export const DEPARTMENTS = [
  "Production",
  "QC",
  "Warehouse",
  "Purchasing",
  "Maintenance",
  "HR",
  "Finance",
  "Sales",
  "Marketing",
  "Management",
  "R&D",
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const CATEGORIES = [
  "Meeting",
  "Audit",
  "Customer",
  "Supplier",
  "Production",
  "Shipment",
  "Training",
  "Maintenance",
  "Document",
  "Purchase Order",
  "Complaint",
  "CAPA",
  "Project",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const STATUSES = [
  "Not Started",
  "In Progress",
  "Waiting",
  "Completed",
  "Cancelled",
  "Delayed",
] as const;
export type Status = (typeof STATUSES)[number];

export const PRIORITIES = ["Critical", "High", "Medium", "Low"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const REMINDER_OFFSETS = [
  { label: "5 min before", minutes: 5 },
  { label: "15 min before", minutes: 15 },
  { label: "30 min before", minutes: 30 },
  { label: "1 hour before", minutes: 60 },
  { label: "3 hours before", minutes: 180 },
  { label: "1 day before", minutes: 1440 },
  { label: "3 days before", minutes: 4320 },
  { label: "1 week before", minutes: 10080 },
] as const;

export const REMINDER_CHANNELS = ["email", "push"] as const;
export type ReminderChannel = (typeof REMINDER_CHANNELS)[number];

export const REPEAT_SCHEDULES = [
  "None",
  "Daily",
  "Weekly",
  "Biweekly",
  "Monthly",
  "Quarterly",
  "Yearly",
] as const;
export type RepeatSchedule = (typeof REPEAT_SCHEDULES)[number];

export const COLOR_LABELS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Red", value: "#EF4444" },
  { name: "Orange", value: "#F97316" },
  { name: "Amber", value: "#F59E0B" },
  { name: "Green", value: "#22C55E" },
  { name: "Teal", value: "#14B8A6" },
  { name: "Purple", value: "#A855F7" },
  { name: "Pink", value: "#EC4899" },
  { name: "Gray", value: "#6B7280" },
] as const;

// Status color-coding per spec: Red = Overdue, Orange = Due Soon, Green = Completed,
// Blue = In Progress, Gray = Waiting.
export const STATUS_COLOR_CLASSES: Record<string, string> = {
  Overdue: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
  "Due Soon": "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
  Completed: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  "In Progress": "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
  Waiting: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/30",
  "Not Started": "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/30",
  Delayed: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
  Cancelled: "bg-gray-400/15 text-gray-500 dark:text-gray-500 border-gray-400/30",
};

export const PRIORITY_COLOR_CLASSES: Record<Priority, string> = {
  Critical: "bg-red-600 text-white",
  High: "bg-orange-500 text-white",
  Medium: "bg-amber-400 text-amber-950",
  Low: "bg-slate-400 text-slate-950",
};
