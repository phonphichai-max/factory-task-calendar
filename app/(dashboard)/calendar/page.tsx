import { createClient } from "@/lib/supabase/server";
import type { Task } from "@/lib/types";
import { CalendarView } from "@/components/calendar/calendar-view";

export default async function CalendarPage() {
  const supabase = createClient();

  const { data: tasksData } = await supabase
    .from("tasks")
    .select("*")
    .order("due_date", { ascending: true });

  return <CalendarView initialTasks={(tasksData ?? []) as Task[]} />;
}
