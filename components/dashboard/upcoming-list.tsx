import Link from "next/link";
import { format, parseISO } from "date-fns";
import { ArrowRight } from "lucide-react";

import type { Task } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskPriorityBadge, TaskStatusBadge } from "@/components/tasks/task-card";

export interface UpcomingListProps {
  tasks: Task[];
}

/** Compact agenda-style list of the next handful of upcoming tasks/meetings,
 * sorted by due date ascending. */
export function UpcomingList({ tasks }: UpcomingListProps) {
  const upcoming = [...tasks]
    .filter((t) => t.status !== "Completed" && t.status !== "Cancelled")
    .sort((a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0))
    .slice(0, 7);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Upcoming</CardTitle>
        <Link href="/tasks" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent className="space-y-2">
        {upcoming.length === 0 && <p className="text-sm text-muted-foreground">Nothing upcoming. Enjoy the calm.</p>}
        {upcoming.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-accent/40"
            style={{ borderLeftColor: task.color_label, borderLeftWidth: 3 }}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{task.title}</p>
              <p className="text-xs text-muted-foreground">
                {task.department} &middot;{" "}
                {(() => {
                  try {
                    return format(parseISO(task.due_date), "MMM d");
                  } catch {
                    return task.due_date;
                  }
                })()}
                {task.due_time ? ` @ ${task.due_time}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <TaskPriorityBadge priority={task.priority} />
              <TaskStatusBadge task={task} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
