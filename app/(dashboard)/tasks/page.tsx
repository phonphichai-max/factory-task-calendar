import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/lib/types";
import { TasksPageClient } from "@/components/tasks/tasks-page-client";

export default async function TasksPage() {
  const supabase = createClient();

  const { data: tasksData } = await supabase
    .from("tasks")
    .select("*, attachments:task_attachments(id, file_name)")
    .order("due_date", { ascending: true });

  return <TasksPageClient initialTasks={(tasksData ?? []) as Task[]} />;
}
