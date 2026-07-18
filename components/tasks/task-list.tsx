"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { format, parseISO } from "date-fns";

import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PRIORITY_COLOR_CLASSES } from "@/lib/constants";
import { useI18n } from "@/components/layout/language-provider";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { TaskStatusBadge } from "@/components/tasks/task-card";

type SortKey = "title" | "department" | "owner_name" | "due_date" | "priority" | "status" | "progress";

const PRIORITY_RANK: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

export interface TaskListProps {
  tasks: Task[];
  onRowClick?: (task: Task) => void;
}

export function TaskList({ tasks, onRowClick }: TaskListProps) {
  const { t } = useI18n();
  const [sortKey, setSortKey] = React.useState<SortKey>("due_date");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("asc");

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const sorted = React.useMemo(() => {
    const copy = [...tasks];
    copy.sort((a, b) => {
      let av: string | number = "";
      let bv: string | number = "";
      if (sortKey === "priority") {
        av = PRIORITY_RANK[a.priority] ?? 99;
        bv = PRIORITY_RANK[b.priority] ?? 99;
      } else if (sortKey === "owner_name") {
        av = a.owner_name ?? "";
        bv = b.owner_name ?? "";
      } else {
        av = (a as any)[sortKey] ?? "";
        bv = (b as any)[sortKey] ?? "";
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [tasks, sortKey, sortDir]);

  function SortHeader({ label, sortField }: { label: string; sortField: SortKey }) {
    const active = sortKey === sortField;
    return (
      <button
        type="button"
        onClick={() => toggleSort(sortField)}
        className="inline-flex items-center gap-1 hover:text-foreground"
      >
        {label}
        {active ? (
          sortDir === "asc" ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            <SortHeader label={t("thTask")} sortField="title" />
          </TableHead>
          <TableHead>
            <SortHeader label={t("thDept")} sortField="department" />
          </TableHead>
          <TableHead>
            <SortHeader label={t("thOwner")} sortField="owner_name" />
          </TableHead>
          <TableHead>
            <SortHeader label={t("dueDate")} sortField="due_date" />
          </TableHead>
          <TableHead>
            <SortHeader label={t("thPrio")} sortField="priority" />
          </TableHead>
          <TableHead>
            <SortHeader label={t("thStatus")} sortField="status" />
          </TableHead>
          <TableHead>
            <SortHeader label={t("thProg")} sortField="progress" />
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.length === 0 && (
          <TableRow>
            <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
              {t("noTasks")}
            </TableCell>
          </TableRow>
        )}
        {sorted.map((task) => (
          <TableRow key={task.id} className="cursor-pointer" onClick={() => onRowClick?.(task)}>
            <TableCell className="max-w-[220px] truncate font-medium">{task.title}</TableCell>
            <TableCell>{task.department}</TableCell>
            <TableCell>{task.owner_name ?? "—"}</TableCell>
            <TableCell className="whitespace-nowrap">
              {(() => {
                try {
                  return format(parseISO(task.due_date), "MMM d, yyyy");
                } catch {
                  return task.due_date;
                }
              })()}
            </TableCell>
            <TableCell>
              <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase", PRIORITY_COLOR_CLASSES[task.priority])}>
                {task.priority}
              </span>
            </TableCell>
            <TableCell>
              <TaskStatusBadge task={task} />
            </TableCell>
            <TableCell className="min-w-[120px]">
              <div className="flex items-center gap-2">
                <Progress value={task.progress} className="w-20" />
                <span className="text-xs text-muted-foreground">{task.progress}%</span>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
