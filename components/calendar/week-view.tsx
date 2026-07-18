"use client";

import * as React from "react";
import { addDays, format, isToday, parseISO, startOfWeek } from "date-fns";

import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { TaskCard } from "@/components/tasks/task-card";

const START_HOUR = 6;
const END_HOUR = 22;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

export interface WeekViewProps {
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

export function WeekView({ cursor, tasks, onSlotClick, onTaskClick, onDrop }: WeekViewProps) {
  const weekStart = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const [dragOverKey, setDragOverKey] = React.useState<string | null>(null);

  const tasksByDayHour = React.useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      try {
        const dayKey = format(parseISO(task.due_date), "yyyy-MM-dd");
        const hour = taskHour(task);
        const key = `${dayKey}-${hour}`;
        const arr = map.get(key) ?? [];
        arr.push(task);
        map.set(key, arr);
      } catch {
        // skip malformed
      }
    }
    return map;
  }, [tasks]);

  return (
    <Card className="overflow-hidden p-0">
      <div className="grid grid-cols-[4rem_repeat(7,1fr)] border-b border-border bg-muted/40">
        <div className="p-2" />
        {days.map((day) => (
          <div key={day.toISOString()} className="border-l border-border p-2 text-center">
            <p className="text-xs font-semibold text-muted-foreground">{format(day, "EEE")}</p>
            <p className={cn("text-sm font-semibold", isToday(day) && "text-primary")}>{format(day, "d")}</p>
          </div>
        ))}
      </div>
      <div className="max-h-[70vh] overflow-y-auto scrollbar-thin">
        {HOURS.map((hour) => (
          <div key={hour} className="grid grid-cols-[4rem_repeat(7,1fr)] border-b border-border">
            <div className="border-r border-border p-1.5 text-right text-[10px] text-muted-foreground">
              {format(new Date(2000, 0, 1, hour), "h a")}
            </div>
            {days.map((day) => {
              const dayKey = format(day, "yyyy-MM-dd");
              const slotKey = `${dayKey}-${hour}`;
              const slotTasks = tasksByDayHour.get(slotKey) ?? [];
              return (
                <div
                  key={slotKey}
                  onClick={() => onSlotClick(dayKey)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverKey(slotKey);
                  }}
                  onDragLeave={() => setDragOverKey((k) => (k === slotKey ? null : k))}
                  onDrop={(e) => {
                    e.preventDefault();
                    const taskId = e.dataTransfer.getData("text/task-id");
                    if (taskId) onDrop(taskId, dayKey, `${String(hour).padStart(2, "0")}:00`);
                    setDragOverKey(null);
                  }}
                  className={cn(
                    "min-h-[3rem] cursor-pointer space-y-1 border-l border-border p-1 transition-colors hover:bg-accent/30",
                    dragOverKey === slotKey && "drag-over"
                  )}
                >
                  {slotTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      compact
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/task-id", task.id)}
                      onClick={(t) => {
                        onTaskClick(t);
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
}
