import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { differenceInCalendarDays, isBefore, isToday, parseISO } from "date-fns";
import type { Task } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Derives the display status (used for color-coding) that overrides the raw
 * DB status when a task has slipped past its due date or is due imminently. */
export function derivedStatusLabel(task: Pick<Task, "status" | "due_date">): string {
  if (task.status === "Completed" || task.status === "Cancelled") return task.status;
  const due = parseISO(task.due_date);
  const now = new Date();
  if (isBefore(due, now) && !isToday(due)) return "Overdue";
  const daysAway = differenceInCalendarDays(due, now);
  if (daysAway <= 2) return "Due Soon";
  return task.status;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max);
}
