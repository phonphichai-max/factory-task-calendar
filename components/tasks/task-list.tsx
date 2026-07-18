"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, File as FileIcon, Paperclip } from "lucide-react";
import { format, parseISO } from "date-fns";

import type { Attachment, Task } from "@/lib/types";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TaskStatusBadge } from "@/components/tasks/task-card";

type SortKey = "title" | "department" | "owner" | "due_date" | "priority" | "status" | "progress";

const PRIORITY_RANK: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

/** Paperclip indicator that lazily fetches signed download URLs (only once,
 * on first hover) and shows image thumbnails / file links in the tooltip. */
function AttachmentIndicator({ taskId, count }: { taskId: string; count: number }) {
  const [attachments, setAttachments] = React.useState<Attachment[] | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function load() {
    if (attachments || loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}/attachments`);
      if (!res.ok) return;
      const { data } = await res.json();
      setAttachments(data ?? []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Tooltip onOpenChange={(open) => open && load()}>
      <TooltipTrigger asChild>
        <Paperclip
          className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
          onClick={(e) => e.stopPropagation()}
          onMouseEnter={load}
        />
      </TooltipTrigger>
      <TooltipContent onClick={(e) => e.stopPropagation()}>
        {loading && <p className="text-xs">Loading...</p>}
        {!loading && attachments && (
          <div className="flex max-w-[240px] flex-wrap gap-1.5">
            {attachments.map((a) => {
              const isImage = a.content_type?.startsWith("image/");
              return (
                <a
                  key={a.id}
                  href={a.signed_url ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={a.file_name}
                  className="flex flex-col items-center gap-0.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!a.signed_url) e.preventDefault();
                  }}
                >
                  {isImage && a.signed_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.signed_url} alt={a.file_name} className="h-10 w-10 rounded object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded bg-muted">
                      <FileIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <span className="max-w-[40px] truncate text-[9px]">{a.file_name}</span>
                </a>
              );
            })}
          </div>
        )}
        {!loading && !attachments && <p className="text-xs">{count} file(s)</p>}
      </TooltipContent>
    </Tooltip>
  );
}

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
      } else if (sortKey === "owner") {
        av = a.owner ?? "";
        bv = b.owner ?? "";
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
            <SortHeader label={t("thOwner")} sortField="owner" />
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
            <TableCell className="max-w-[220px] font-medium">
              <div className="flex items-center gap-1.5">
                <span className="truncate">{task.title}</span>
                {task.attachments && task.attachments.length > 0 && (
                  <AttachmentIndicator taskId={task.id} count={task.attachments.length} />
                )}
              </div>
            </TableCell>
            <TableCell>{task.department}</TableCell>
            <TableCell>{task.owner ?? "—"}</TableCell>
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
