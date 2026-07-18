import type { Task } from "./types";

/** Client-side substring match across Task Name / Owner / Department /
 * Category / Status / Priority / Date, per the Search spec section. */
export function matchesTaskSearch(task: Task, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.trim().toLowerCase();
  const haystack = [
    task.title,
    task.owner_name ?? "",
    task.department,
    task.category,
    task.status,
    task.priority,
    task.due_date,
    task.start_date,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}
