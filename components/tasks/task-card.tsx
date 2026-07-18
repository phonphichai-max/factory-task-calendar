"use client";

import * as React from "react";
import { format, parseISO } from "date-fns";
import { Clock, MapPin, Paperclip } from "lucide-react";

import { cn, derivedStatusLabel } from "@/lib/utils";
import { PRIORITY_COLOR_CLASSES, STATUS_COLOR_CLASSES } from "@/lib/constants";
import type { Task } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export interface TaskCardProps {
  task: Task;
  onClick?: (task: Task) => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent, task: Task) => void;
  compact?: boolean;
  className?: string;
}

/** Reusable compact task chip/card used across calendar cells, agenda lists,
 * and dashboard widgets. Color-coded by derived status + priority badge. */
export function TaskCard({ task, onClick, draggable, onDragStart, compact, className }: TaskCardProps) {
  const statusLabel = derivedStatusLabel(task);
  const statusClasses = STATUS_COLOR_CLASSES[statusLabel] ?? STATUS_COLOR_CLASSES["Not Started"];

  return (
    <div
      draggable={draggable}
      onDragStart={(e) => onDragStart?.(e, task)}
      onClick={() => onClick?.(task)}
      className={cn(
        "group cursor-pointer rounded-lg border px-2 py-1.5 text-left shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-soft",
        statusClasses,
        compact && "px-1.5 py-1",
        className
      )}
      style={{ borderLeftColor: task.color_label, borderLeftWidth: 3 }}
      title={task.title}
    >
      <div className="flex items-center justify-between gap-1">
        <p className={cn("truncate font-medium", compact ? "text-[11px]" : "text-xs")}>{task.title}</p>
        {!compact && (
          <span
            className={cn(
              "shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold uppercase leading-none",
              PRIORITY_COLOR_CLASSES[task.priority]
            )}
          >
            {task.priority[0]}
          </span>
        )}
      </div>
      {!compact && (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] opacity-80">
          {task.due_time && (
            <span className="inline-flex items-center gap-0.5">
              <Clock className="h-2.5 w-2.5" />
              {task.due_time}
            </span>
          )}
          {task.location && (
            <span className="inline-flex items-center gap-0.5 truncate">
              <MapPin className="h-2.5 w-2.5" />
              {task.location}
            </span>
          )}
          {task.attachments && task.attachments.length > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <Paperclip className="h-2.5 w-2.5" />
              {task.attachments.length}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function TaskPriorityBadge({ priority }: { priority: Task["priority"] }) {
  return <Badge className={cn(PRIORITY_COLOR_CLASSES[priority])}>{priority}</Badge>;
}

export function TaskStatusBadge({ task }: { task: Pick<Task, "status" | "due_date"> }) {
  const label = derivedStatusLabel(task);
  return (
    <Badge variant="outline" className={cn("border", STATUS_COLOR_CLASSES[label])}>
      {label}
    </Badge>
  );
}

export function formatTaskDate(iso: string) {
  try {
    return format(parseISO(iso), "MMM d, yyyy");
  } catch {
    return iso;
  }
}
