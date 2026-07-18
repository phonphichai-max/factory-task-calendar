"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";

import type { Task } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { TaskCard } from "@/components/tasks/task-card";

export interface AgendaViewProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

/** Flat list grouped by due date, ascending — good for mobile / at-a-glance
 * scanning of everything on the books. */
export function AgendaView({ tasks, onTaskClick }: AgendaViewProps) {
  const grouped = React.useMemo(() => {
    const map = new Map<string, Task[]>();
    const sorted = [...tasks].sort((a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0));
    for (const task of sorted) {
      const arr = map.get(task.due_date) ?? [];
      arr.push(task);
      map.set(task.due_date, arr);
    }
    return Array.from(map.entries());
  }, [tasks]);

  if (grouped.length === 0) {
    return (
      <Card className="p-10 text-center text-sm text-muted-foreground">
        No tasks scheduled.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {grouped.map(([dateIso, dayTasks]) => (
        <Card key={dateIso} className="p-4">
          <p className="mb-3 text-sm font-semibold">
            {(() => {
              try {
                return format(parseISO(dateIso), "EEEE, MMMM d, yyyy");
              } catch {
                return dateIso;
              }
            })()}
          </p>
          <div className="space-y-2">
            {dayTasks.map((task) => (
              <TaskCard key={task.id} task={task} onClick={onTaskClick} />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
