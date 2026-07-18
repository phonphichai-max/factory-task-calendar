import { addDays, isToday, isWithinInterval, parseISO, startOfDay } from "date-fns";

import { createClient } from "@/lib/supabase/server";
import { derivedStatusLabel } from "@/lib/utils";
import type { DashboardCounts, Profile, Task } from "@/lib/types";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { ChartsSection } from "@/components/dashboard/charts-section";
import { UpcomingList } from "@/components/dashboard/upcoming-list";

function computeCounts(tasks: Task[]): DashboardCounts {
  const now = new Date();
  const weekFromNow = addDays(now, 7);
  const twoWeeksFromNow = addDays(now, 14);

  let todayTasks = 0;
  let overdueTasks = 0;
  let dueThisWeek = 0;
  let completedTasks = 0;
  let highPriorityTasks = 0;
  let upcomingMeetings = 0;
  let productionFollowUp = 0;
  let customerProjects = 0;

  for (const task of tasks) {
    let due: Date;
    try {
      due = parseISO(task.due_date);
    } catch {
      continue;
    }

    if (isToday(due)) todayTasks++;
    if (derivedStatusLabel(task) === "Overdue") overdueTasks++;
    if (isWithinInterval(due, { start: startOfDay(now), end: weekFromNow }) && task.status !== "Completed") {
      dueThisWeek++;
    }
    if (task.status === "Completed") completedTasks++;
    if ((task.priority === "Critical" || task.priority === "High") && task.status !== "Completed") {
      highPriorityTasks++;
    }
    if (
      (task.category === "Meeting" || task.is_meeting) &&
      due >= startOfDay(now) &&
      due <= twoWeeksFromNow
    ) {
      upcomingMeetings++;
    }
    if (task.category === "Production" && task.status !== "Completed") {
      productionFollowUp++;
    }
    if ((task.category === "Customer" || task.category === "Project") && task.status !== "Completed") {
      customerProjects++;
    }
  }

  return {
    todayTasks,
    overdueTasks,
    dueThisWeek,
    completedTasks,
    highPriorityTasks,
    upcomingMeetings,
    productionFollowUp,
    customerProjects,
  };
}

export default async function DashboardPage() {
  const supabase = createClient();

  const [{ data: tasksData }, { data: profilesData }] = await Promise.all([
    supabase.from("tasks").select("*"),
    supabase.from("profiles").select("*"),
  ]);

  const profiles = (profilesData ?? []) as Profile[];
  const profileMap = new Map(profiles.map((p) => [p.id, p.full_name]));

  const tasks: Task[] = ((tasksData ?? []) as Task[]).map((t) => ({
    ...t,
    owner_name: profileMap.get(t.owner_id) ?? t.owner_name,
  }));

  const counts = computeCounts(tasks);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Plant-wide overview of tasks, schedules, and performance.
        </p>
      </div>

      <SummaryCards counts={counts} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ChartsSection tasks={tasks} />
        </div>
        <div>
          <UpcomingList tasks={tasks} />
        </div>
      </div>
    </div>
  );
}
