import type {
  Category,
  Department,
  Priority,
  RepeatSchedule,
  Status,
} from "./constants";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface TaskReminder {
  minutes_before: number;
  channel: "email" | "push";
}

export interface Attachment {
  id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  content_type: string;
  uploaded_at: string;
  uploaded_by: string;
  /** Time-limited download/view URL, only present when fetched via
   * GET /api/tasks/[id]/attachments (which signs it server-side). */
  signed_url?: string | null;
}

export interface Comment {
  id: string;
  task_id: string;
  author_id: string;
  author_name?: string;
  body: string;
  mentions: string[];
  created_at: string;
}

export interface ActivityLogEntry {
  id: string;
  task_id: string;
  actor_id: string;
  actor_name?: string;
  action: string;
  detail: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  department: Department;
  category: Category;
  /** Plain display-name text, not an account reference — anyone can type
   * any name here, no account/session required. */
  owner: string | null;
  /** Plain display-name text, same as owner. */
  assigned_to: string[];
  start_date: string; // ISO date
  due_date: string; // ISO date
  due_time: string | null; // HH:mm
  priority: Priority;
  status: Status;
  progress: number; // 0-100
  estimated_hours: number | null;
  location: string | null;
  repeat_schedule: RepeatSchedule;
  reminders: TaskReminder[];
  checklist: ChecklistItem[];
  attachments?: Attachment[];
  comments?: Comment[];
  is_meeting: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export type TaskInput = Omit<
  Task,
  "id" | "created_at" | "updated_at" | "created_by" | "attachments" | "comments"
>;

export interface DashboardCounts {
  todayTasks: number;
  overdueTasks: number;
  dueThisWeek: number;
  completedTasks: number;
  highPriorityTasks: number;
  upcomingMeetings: number;
  productionFollowUp: number;
  customerProjects: number;
}

export interface TaskFilters {
  search: string;
  department: Department | "All";
  owner: string | "All";
  /** "Overdue" is a derived label (see derivedStatusLabel), not a real DB
   * status — used by the dashboard's Overdue tile drill-down link. */
  status: Status | "Overdue" | "All";
  /** Comma-separated list of Priority values is supported (e.g. dashboard's
   * "High Priority" tile links to "Critical,High"). */
  priority: Priority | "All" | (string & {});
  /** Comma-separated list of Category values is supported (e.g. dashboard's
   * "Customer Projects" tile links to "Customer,Project"). */
  category: Category | "All" | (string & {});
  dateFrom: string | null;
  dateTo: string | null;
}

export type CalendarViewMode = "day" | "week" | "month" | "agenda";
