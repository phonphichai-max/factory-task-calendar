"use client";

import * as React from "react";
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TaskCard } from "@/components/tasks/task-card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card } from "@/components/ui/card";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_VISIBLE = 3;

export interface MonthViewProps {
  cursor: Date;
  tasks: Task[];
  onDayClick: (dateIso: string) => void;
  onTaskClick: (task: Task) => void;
  onDrop: (taskId: string, newDueDate: string) => void;
}

export function MonthView({ cursor, tasks, onDayClick, onTaskClick, onDrop }: MonthViewProps) {
  const gridStart = startOfWeek(startOfMonth(cursor));
  const gridEnd = endOfWeek(endOfMonth(cursor));
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const [dragOverDay, setDragOverDay] = React.useState<string | null>(null);

  const tasksByDay = React.useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      try {
        const key = format(parseISO(task.due_date), "yyyy-MM-dd");
        const arr = map.get(key) ?? [];
        arr.push(task);
        map.set(key, arr);
      } catch {
        // skip tasks with malformed dates
      }
    }
    return map;
  }, [tasks]);

  return (
    <Card className="overflow-hidden p-0">
      <div className="grid grid-cols-7 border-b border-border bg-muted/40">
        {WEEKDAYS.map((d) => (
          <div key={d} className="px-2 py-2 text-center text-xs font-semibold text-muted-foreground">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 auto-rows-fr">
        {days.map((day) => {
          const dayKey = format(day, "yyyy-MM-dd");
          const dayTasks = tasksByDay.get(dayKey) ?? [];
          const visible = dayTasks.slice(0, MAX_VISIBLE);
          const overflow = dayTasks.length - visible.length;
          const inMonth = isSameMonth(day, cursor);

          return (
            <div
              key={dayKey}
              onClick={() => onDayClick(dayKey)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverDay(dayKey);
              }}
              onDragLeave={() => setDragOverDay((d) => (d === dayKey ? null : d))}
              onDrop={(e) => {
                e.preventDefault();
                const taskId = e.dataTransfer.getData("text/task-id");
                if (taskId) onDrop(taskId, dayKey);
                setDragOverDay(null);
              }}
              className={cn(
                "min-h-[7rem] cursor-pointer border-b border-r border-border p-1.5 transition-colors last:border-r-0 hover:bg-accent/40",
                !inMonth && "bg-muted/20 text-muted-foreground/60",
                dragOverDay === dayKey && "drag-over"
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                    isToday(day) && "bg-primary text-primary-foreground"
                  )}
                >
                  {format(day, "d")}
                </span>
              </div>
              <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                {visible.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    compact
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/task-id", task.id)}
                    onClick={onTaskClick}
                  />
                ))}
                {overflow > 0 && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className="w-full rounded-md bg-muted px-1.5 py-0.5 text-left text-[10px] font-medium text-muted-foreground hover:bg-accent"
                      >
                        +{overflow} more
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 space-y-1.5">
                      <p className="mb-1 text-xs font-semibold">{format(day, "MMM d, yyyy")}</p>
                      {dayTasks.map((task) => (
                        <TaskCard key={task.id} task={task} compact onClick={onTaskClick} />
                      ))}
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
