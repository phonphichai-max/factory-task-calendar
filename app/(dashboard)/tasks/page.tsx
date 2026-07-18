import { createClient } from "@/lib/supabase/server";
import type { Profile, Task } from "@/lib/types";
import { TasksPageClient } from "@/components/tasks/tasks-page-client";

export default async function TasksPage() {
  const supabase = createClient();

  const [{ data: tasksData }, { data: profilesData }] = await Promise.all([
    supabase.from("tasks").select("*").order("due_date", { ascending: true }),
    supabase.from("profiles").select("*").order("full_name", { ascending: true }),
  ]);

  const profiles = (profilesData ?? []) as Profile[];
  const profileMap = new Map(profiles.map((p) => [p.id, p.full_name]));

  const tasks: Task[] = ((tasksData ?? []) as Task[]).map((t) => ({
    ...t,
    owner_name: profileMap.get(t.owner_id) ?? t.owner_name,
    assigned_names: (t.assigned_to ?? []).map((id) => profileMap.get(id) ?? id),
  }));

  return <TasksPageClient initialTasks={tasks} profiles={profiles} />;
}
