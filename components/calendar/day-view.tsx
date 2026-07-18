"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";

import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { TaskCard } from "@/components/tasks/task-card";

const START_HOUR = 6;
const END_HOUR = 22;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

export interface DayViewProps {
  cursor: Date;
  tasks: Task[];
  onSlotClick: (dateIso: string) => void;
  onTaskClick: (task: Task) => void;
  onDrop: (taskId: string, newDueDate: string, newDueTime: string) => void;
}

function taskHour(task: Task): number {
  if (!task.due_time) return START_HOUR;
  const [h] = task.due_time.split(":").map(Number);
  return Number.isFinite(h) ? h : START_HOUR;
}

export function DayView({ cursor, tasks, onSlotClick, onTaskClick, onDrop }: DayViewProps) {
  const dayKey = format(cursor, "yyyy-MM-dd");
  const [dragOverHour, setDragOverHour] = React.useState<number | null>(null);

  const dayTasks = React.useMemo(
    () =>
      tasks.filter((t) => {
        try {
          return format(parseISO(t.due_date), "yyyy-MM-dd") === dayKey;
        } catch {
          return false;
        }
      }),
    [tasks, dayKey]
  );

  const tasksByHour = React.useMemo(() => {
    const map = new Map<number, Task[]>();
    for (const task of dayTasks) {
      const hour = taskHour(task);
      const arr = map.get(hour) ?? [];
      arr.push(task);
      map.set(hour, arr);
    }
    return map;
  }, [dayTasks]);

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-border bg-muted/40 p-3 text-center">
        <p className="text-sm font-semibold">{format(cursor, "EEEE, MMMM d, yyyy")}</p>
        <p className="text-xs text-muted-foreground">{dayTasks.length} task(s) scheduled</p>
      </div>
      <div className="max-h-[70vh] overflow-y-auto scrollbar-thin">
        {HOURS.map((hour) => {
          const slotTasks = tasksByHour.get(hour) ?? [];
          return (
            <div key={hour} className="grid grid-cols-[5rem_1fr] border-b border-border">
              <div className="border-r border-border p-2 text-right text-xs text-muted-foreground">
                {format(new Date(2000, 0, 1, hour), "h a")}
              </div>
              <div
                onClick={() => onSlotClick(dayKey)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverHour(hour);
                }}
                onDragLeave={() => setDragOverHour((h) => (h === hour ? null : h))}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData("text/task-id");
                  if (taskId) onDrop(taskId, dayKey, `${String(hour).padStart(2, "0")}:00`);
                  setDragOverHour(null);
                }}
                className={cn(
                  "min-h-[3.5rem] cursor-pointer space-y-1 p-2 transition-colors hover:bg-accent/30",
                  dragOverHour === hour && "drag-over"
                )}
              >
                {slotTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/task-id", task.id)}
                    onClick={onTaskClick}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
