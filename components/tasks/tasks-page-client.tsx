"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

import type { Task, TaskFilters as TaskFiltersType } from "@/lib/types";
import { TEAM_NAMES } from "@/lib/constants";
import { matchesTaskSearch } from "@/lib/task-search";
import { derivedStatusLabel } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { TaskSearch } from "@/components/tasks/task-search";
import { TaskFiltersBar } from "@/components/tasks/task-filters";
import { TaskList } from "@/components/tasks/task-list";
import { TaskModal } from "@/components/tasks/task-modal";
import { useI18n } from "@/components/layout/language-provider";

const EMPTY_FILTERS: TaskFiltersType = {
  search: "",
  department: "All",
  owner: "All",
  status: "All",
  priority: "All",
  category: "All",
  dateFrom: null,
  dateTo: null,
};

export interface TasksPageClientProps {
  initialTasks: Task[];
}

export function TasksPageClient({ initialTasks }: TasksPageClientProps) {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const [tasks, setTasks] = React.useState<Task[]>(initialTasks);
  const [filters, setFilters] = React.useState<TaskFiltersType>({
    ...EMPTY_FILTERS,
    search: searchParams.get("search") ?? "",
    department: (searchParams.get("department") as TaskFiltersType["department"]) ?? "All",
    status: (searchParams.get("status") as TaskFiltersType["status"]) ?? "All",
    priority: (searchParams.get("priority") as TaskFiltersType["priority"]) ?? "All",
    category: (searchParams.get("category") as TaskFiltersType["category"]) ?? "All",
    dateFrom: searchParams.get("dateFrom"),
    dateTo: searchParams.get("dateTo"),
  });
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);

  const ownerOptions = React.useMemo(() => {
    const names = new Set<string>(TEAM_NAMES);
    for (const task of tasks) {
      if (task.owner) names.add(task.owner);
      for (const a of task.assigned_to) names.add(a);
    }
    return Array.from(names).sort();
  }, [tasks]);

  const filtered = React.useMemo(() => {
    return tasks.filter((task) => {
      if (!matchesTaskSearch(task, filters.search)) return false;
      if (filters.department !== "All" && task.department !== filters.department) return false;
      if (filters.owner !== "All" && task.owner !== filters.owner) return false;
      if (filters.status === "Overdue") {
        if (derivedStatusLabel(task) !== "Overdue") return false;
      } else if (filters.status !== "All" && task.status !== filters.status) {
        return false;
      }
      if (filters.priority !== "All" && !filters.priority.split(",").includes(task.priority)) {
        return false;
      }
      if (filters.category !== "All" && !filters.category.split(",").includes(task.category)) {
        return false;
      }
      if (filters.dateFrom && task.due_date < filters.dateFrom) return false;
      if (filters.dateTo && task.due_date > filters.dateTo) return false;
      return true;
    });
  }, [tasks, filters]);

  function openCreate() {
    setEditingTask(null);
    setModalOpen(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("tasks")}</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} of {tasks.length} {t("tasksWord")}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <TaskSearch value={filters.search} onChange={(v) => setFilters((f) => ({ ...f, search: v }))} />
          <Button onClick={openCreate} className="gap-1.5">
            <Plus className="h-4 w-4" />
            {t("newTask")}
          </Button>
        </div>
      </div>

      <TaskFiltersBar filters={filters} onChange={setFilters} ownerOptions={ownerOptions} />

      <Card className="p-0">
        <TaskList tasks={filtered} onRowClick={openEdit} />
      </Card>

      <TaskModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        mode={editingTask ? "edit" : "create"}
        task={editingTask}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
