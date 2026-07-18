"use client";

import * as React from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface CalendarMiniProps {
  selected?: Date | null;
  onSelect?: (date: Date) => void;
  className?: string;
  month?: Date;
  onMonthChange?: (date: Date) => void;
}

/** Small self-contained month-grid date picker (no external date-picker
 * dependency) built with date-fns, used for date inputs / filters. */
export function CalendarMini({ selected, onSelect, className, month, onMonthChange }: CalendarMiniProps) {
  const [internalMonth, setInternalMonth] = React.useState<Date>(month ?? selected ?? new Date());
  const viewMonth = month ?? internalMonth;

  const setMonth = (d: Date) => {
    setInternalMonth(d);
    onMonthChange?.(d);
  };

  const gridStart = startOfWeek(startOfMonth(viewMonth));
  const gridEnd = endOfWeek(endOfMonth(viewMonth));
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  return (
    <div className={cn("w-72 rounded-2xl border border-border bg-popover p-3 shadow-soft", className)}>
      <div className="mb-2 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setMonth(subMonths(viewMonth, 1))}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-semibold">{format(viewMonth, "MMMM yyyy")}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setMonth(addMonths(viewMonth, 1))}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const inMonth = isSameMonth(day, viewMonth);
          const active = selected ? isSameDay(day, selected) : false;
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelect?.(day)}
              className={cn(
                "aspect-square rounded-lg text-xs transition-colors hover:bg-accent",
                !inMonth && "text-muted-foreground/40",
                isToday(day) && !active && "border border-primary/50",
                active && "bg-primary text-primary-foreground hover:bg-primary"
              )}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>
    </div>
  );
}
