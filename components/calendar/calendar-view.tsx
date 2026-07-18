"use client";

import * as React from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  format,
  subDays,
  subMonths,
  subWeeks,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

import type { CalendarViewMode, Profile, Task } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskModal } from "@/components/tasks/task-modal";
import { MonthView } from "@/components/calendar/month-view";
import { WeekView } from "@/components/calendar/week-view";
import { DayView } from "@/components/calendar/day-view";
import { AgendaView } from "@/components/calendar/agenda-view";
import { useToast } from "@/lib/hooks/use-toast";
import { useI18n } from "@/components/layout/language-provider";

export interface CalendarViewProps {
  initialTasks: Task[];
  profiles: Profile[];
}

export function CalendarView({ initialTasks, profiles }: CalendarViewProps) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [tasks, setTasks] = React.useState<Task[]>(initialTasks);
  const [viewMode, setViewMode] = React.useState<CalendarViewMode>("month");
  const [cursor, setCursor] = React.useState<Date>(new Date());
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [defaultDate, setDefaultDate] = React.useState<string | undefined>(undefined);

  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch("/api/tasks");
      if (!res.ok) return;
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : data.data ?? []);
    } catch {
      // keep existing tasks on failure
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  function goToday() {
    setCursor(new Date());
  }

  function goPrev() {
    setCursor((c) => {
      if (viewMode === "month") return subMonths(c, 1);
      if (viewMode === "week") return subWeeks(c, 1);
      if (viewMode === "day") return subDays(c, 1);
      return subMonths(c, 1);
    });
  }

  function goNext() {
    setCursor((c) => {
      if (viewMode === "month") return addMonths(c, 1);
      if (viewMode === "week") return addWeeks(c, 1);
      if (viewMode === "day") return addDays(c, 1);
      return addMonths(c, 1);
    });
  }

  function openCreateAt(dateIso: string) {
    setEditingTask(null);
    setDefaultDate(dateIso);
    setModalOpen(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setDefaultDate(undefined);
    setModalOpen(true);
  }

  function handleSaved(task: Task) {
    setTasks((prev) => {
      const exists = prev.some((t) => t.id === task.id);
      return exists ? prev.map((t) => (t.id === task.id ? task : t)) : [task, ...prev];
    });
  }

  function handleDeleted(taskId: string) {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }

  async function handleDrop(taskId: string, newDueDate: string, newDueTime?: string | null) {
    const prevTasks = tasks;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, due_date: newDueDate, due_time: newDueTime !== undefined ? newDueTime : t.due_time }
          : t
      )
    );
    try {
      const body: Record<string, unknown> = { due_date: newDueDate };
      if (newDueTime !== undefined) body.due_time = newDueTime;
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      toast({ title: t("rescheduled") });
    } catch {
      setTasks(prevTasks);
      toast({ title: "Could not reschedule task", variant: "destructive" });
    }
  }

  const headerLabel = React.useMemo(() => {
    if (viewMode === "month") return format(cursor, "MMMM yyyy");
    if (viewMode === "week" || viewMode === "day") return format(cursor, "MMMM d, yyyy");
    return t("agenda");
  }, [cursor, viewMode, t]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("calendar")}</h1>
          <p className="text-sm text-muted-foreground">{headerLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-border p-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goPrev} aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8" onClick={goToday}>
              {t("today")}
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goNext} aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as CalendarViewMode)}>
            <TabsList>
              <TabsTrigger value="day">{t("day")}</TabsTrigger>
              <TabsTrigger value="week">{t("week")}</TabsTrigger>
              <TabsTrigger value="month">{t("month")}</TabsTrigger>
              <TabsTrigger value="agenda">{t("agenda")}</TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            className="gap-1.5"
            onClick={() => openCreateAt(format(cursor, "yyyy-MM-dd"))}
          >
            <Plus className="h-4 w-4" />
            {t("addTask")}
          </Button>
        </div>
      </div>

      {viewMode === "month" && (
        <MonthView cursor={cursor} tasks={tasks} onDayClick={openCreateAt} onTaskClick={openEdit} onDrop={handleDrop} />
      )}
      {viewMode === "week" && (
        <WeekView cursor={cursor} tasks={tasks} onSlotClick={openCreateAt} onTaskClick={openEdit} onDrop={handleDrop} />
      )}
      {viewMode === "day" && (
        <DayView cursor={cursor} tasks={tasks} onSlotClick={openCreateAt} onTaskClick={openEdit} onDrop={handleDrop} />
      )}
      {viewMode === "agenda" && <AgendaView tasks={tasks} onTaskClick={openEdit} />}

      <TaskModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        mode={editingTask ? "edit" : "create"}
        task={editingTask}
        profiles={profiles}
        defaultDate={defaultDate}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
