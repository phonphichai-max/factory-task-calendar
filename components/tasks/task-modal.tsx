"use client";

import * as React from "react";
import { File as FileIcon, X } from "lucide-react";

import {
  CATEGORIES,
  DEPARTMENTS,
  PRIORITIES,
  REMINDER_OFFSETS,
  REPEAT_SCHEDULES,
  STATUSES,
  TEAM_NAMES,
} from "@/lib/constants";
import type { Attachment, ChecklistItem, Task, TaskInput, TaskReminder } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/lib/hooks/use-toast";
import { useI18n } from "@/components/layout/language-provider";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const EMPTY_TASK: TaskInput = {
  title: "",
  description: "",
  department: DEPARTMENTS[0],
  category: CATEGORIES[0],
  owner: "",
  assigned_to: [],
  start_date: new Date().toISOString().slice(0, 10),
  due_date: new Date().toISOString().slice(0, 10),
  due_time: null,
  priority: "Medium",
  status: "Not Started",
  progress: 0,
  estimated_hours: null,
  location: "",
  repeat_schedule: "None",
  reminders: [],
  checklist: [],
  is_meeting: false,
};

export interface TaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  task?: Task | null;
  defaultDate?: string;
  onSaved?: (task: Task) => void;
  onDeleted?: (taskId: string) => void;
}

type FormErrors = Partial<Record<"title" | "department" | "category" | "owner" | "start_date" | "due_date" | "priority", string>>;

export function TaskModal({
  open,
  onOpenChange,
  mode,
  task,
  defaultDate,
  onSaved,
  onDeleted,
}: TaskModalProps) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [form, setForm] = React.useState<TaskInput>(EMPTY_TASK);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [saving, setSaving] = React.useState(false);
  const [checklistInput, setChecklistInput] = React.useState("");
  const [assigneeInput, setAssigneeInput] = React.useState("");
  const [pendingFiles, setPendingFiles] = React.useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = React.useState<Attachment[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    if (mode === "edit" && task) {
      const { id, created_at, updated_at, created_by, attachments, comments, ...rest } = task;
      setForm(rest);
    } else {
      setForm({
        ...EMPTY_TASK,
        start_date: defaultDate ?? EMPTY_TASK.start_date,
        due_date: defaultDate ?? EMPTY_TASK.due_date,
      });
    }
    setErrors({});
    setChecklistInput("");
    setAssigneeInput("");
    setPendingFiles([]);
    setExistingAttachments([]);
  }, [open, mode, task, defaultDate]);

  React.useEffect(() => {
    if (!open || mode !== "edit" || !task) return;
    let active = true;
    setAttachmentsLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/tasks/${task.id}/attachments`);
        if (!res.ok) return;
        const { data } = await res.json();
        if (active) setExistingAttachments(data ?? []);
      } finally {
        if (active) setAttachmentsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, mode, task]);

  function update<K extends keyof TaskInput>(key: K, value: TaskInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate(): boolean {
    const next: FormErrors = {};
    if (!form.title.trim()) next.title = "Title is required";
    if (!form.department) next.department = "Department is required";
    if (!form.category) next.category = "Category is required";
    if (!form.owner?.trim()) next.owner = "Owner is required";
    if (!form.start_date) next.start_date = "Start date is required";
    if (!form.due_date) next.due_date = "Due date is required";
    if (!form.priority) next.priority = "Priority is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function uploadPendingFiles(taskId: string) {
    if (pendingFiles.length === 0) return;
    for (const file of pendingFiles) {
      const fd = new FormData();
      fd.append("file", file);
      try {
        await fetch(`/api/tasks/${taskId}/attachments`, { method: "POST", body: fd });
      } catch {
        // best-effort; a failed attachment upload shouldn't block task save
      }
    }
  }

  async function removeExistingAttachment(attachmentId: string) {
    if (!task) return;
    if (!confirm("Remove this attachment? This cannot be undone.")) return;
    const prev = existingAttachments;
    setExistingAttachments((list) => list.filter((a) => a.id !== attachmentId));
    try {
      const res = await fetch(`/api/tasks/${task.id}/attachments/${attachmentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setExistingAttachments(prev);
      toast({ title: "Could not remove attachment", variant: "destructive" });
    }
  }

  async function handleSave() {
    if (!validate()) {
      toast({ title: "Please fix the highlighted fields", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      let saved: Task;
      if (mode === "create") {
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) throw new Error(await res.text());
        saved = (await res.json()).data;
        await uploadPendingFiles(saved.id);
      } else if (task) {
        const res = await fetch(`/api/tasks/${task.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) throw new Error(await res.text());
        saved = (await res.json()).data;
        await uploadPendingFiles(task.id);
      } else {
        throw new Error("Missing task for edit");
      }
      toast({ title: mode === "create" ? t("taskAdded") : "Task updated" });
      onSaved?.(saved);
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Could not save task",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!task) return;
    if (!confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      toast({ title: t("taskDeleted") });
      onDeleted?.(task.id);
      onOpenChange(false);
    } catch (err) {
      toast({ title: "Could not delete task", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  function addAssignee() {
    const val = assigneeInput.trim();
    if (val && !form.assigned_to.includes(val)) {
      update("assigned_to", [...form.assigned_to, val]);
    }
    setAssigneeInput("");
  }

  function removeAssignee(name: string) {
    update("assigned_to", form.assigned_to.filter((x) => x !== name));
  }

  function addChecklistItem() {
    const val = checklistInput.trim();
    if (!val) return;
    const item: ChecklistItem = { id: crypto.randomUUID(), label: val, done: false };
    update("checklist", [...form.checklist, item]);
    setChecklistInput("");
  }

  function toggleChecklistItem(id: string) {
    update(
      "checklist",
      form.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c))
    );
  }

  function removeChecklistItem(id: string) {
    update("checklist", form.checklist.filter((c) => c.id !== id));
  }

  function toggleReminder(minutes: number) {
    const exists = form.reminders.find((r) => r.minutes_before === minutes);
    if (exists) {
      update("reminders", form.reminders.filter((r) => r.minutes_before !== minutes));
    } else {
      const reminder: TaskReminder = { minutes_before: minutes, channel: "email" };
      update("reminders", [...form.reminders, reminder]);
    }
  }

  function setReminderChannel(minutes: number, channel: "email" | "push") {
    update(
      "reminders",
      form.reminders.map((r) => (r.minutes_before === minutes ? { ...r, channel } : r))
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Create Task" : "Edit Task"}</DialogTitle>
        </DialogHeader>

        <datalist id="team-name-suggestions">
          {TEAM_NAMES.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              aria-invalid={!!errors.title}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="description">{t("description")}</Label>
            <Textarea
              id="description"
              value={form.description ?? ""}
              onChange={(e) => update("description", e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("department")} *</Label>
            <Select value={form.department} onValueChange={(v) => update("department", v as TaskInput["department"])}>
              <SelectTrigger aria-invalid={!!errors.department}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("category")} *</Label>
            <Select value={form.category} onValueChange={(v) => update("category", v as TaskInput["category"])}>
              <SelectTrigger aria-invalid={!!errors.category}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="owner">{t("owner")} *</Label>
            <Input
              id="owner"
              list="team-name-suggestions"
              value={form.owner ?? ""}
              onChange={(e) => update("owner", e.target.value)}
              aria-invalid={!!errors.owner}
              placeholder="Type a name"
            />
            {errors.owner && <p className="text-xs text-destructive">{errors.owner}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>{t("priority")} *</Label>
            <Select value={form.priority} onValueChange={(v) => update("priority", v as TaskInput["priority"])}>
              <SelectTrigger aria-invalid={!!errors.priority}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="assigned_to">{t("assignedTo")}</Label>
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-input p-2">
              {form.assigned_to.map((name) => (
                <Badge key={name} variant="secondary" className="gap-1">
                  {name}
                  <button type="button" onClick={() => removeAssignee(name)} aria-label={`Remove assignee ${name}`}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <input
                id="assigned_to"
                list="team-name-suggestions"
                value={assigneeInput}
                onChange={(e) => setAssigneeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addAssignee();
                  }
                }}
                placeholder="Type a name and press Enter"
                className="min-w-[8rem] flex-1 border-0 bg-transparent p-1 text-sm outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="start_date">{t("start")} *</Label>
            <Input
              id="start_date"
              type="date"
              value={form.start_date}
              onChange={(e) => update("start_date", e.target.value)}
              aria-invalid={!!errors.start_date}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="due_date">{t("dueDate")} *</Label>
            <Input
              id="due_date"
              type="date"
              value={form.due_date}
              onChange={(e) => update("due_date", e.target.value)}
              aria-invalid={!!errors.due_date}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="due_time">{t("dueTime")}</Label>
            <Input
              id="due_time"
              type="time"
              value={form.due_time ?? ""}
              onChange={(e) => update("due_time", e.target.value || null)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("status")}</Label>
            <Select value={form.status} onValueChange={(v) => update("status", v as TaskInput["status"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="progress">{t("progress")}</Label>
              <span className="text-xs text-muted-foreground">{form.progress}%</span>
            </div>
            <input
              id="progress"
              type="range"
              min={0}
              max={100}
              step={5}
              value={form.progress}
              onChange={(e) => update("progress", Number(e.target.value))}
              className="w-full accent-primary"
            />
            <Progress value={form.progress} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="estimated_hours">{t("estHours")}</Label>
            <Input
              id="estimated_hours"
              type="number"
              min={0}
              step={0.5}
              value={form.estimated_hours ?? ""}
              onChange={(e) => update("estimated_hours", e.target.value === "" ? null : Number(e.target.value))}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="location">{t("location")}</Label>
            <Input
              id="location"
              value={form.location ?? ""}
              onChange={(e) => update("location", e.target.value)}
              placeholder="e.g. Cold Storage Bay 2"
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("repeat")}</Label>
            <Select value={form.repeat_schedule} onValueChange={(v) => update("repeat_schedule", v as TaskInput["repeat_schedule"])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPEAT_SCHEDULES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 space-y-1.5 sm:pt-6">
            <Checkbox
              id="is_meeting"
              checked={form.is_meeting}
              onCheckedChange={(v) => update("is_meeting", Boolean(v))}
            />
            <Label htmlFor="is_meeting" className="cursor-pointer">
              This is a meeting
            </Label>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label>{t("reminder")}</Label>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {REMINDER_OFFSETS.map((opt) => {
                const active = form.reminders.find((r) => r.minutes_before === opt.minutes);
                return (
                  <div
                    key={opt.minutes}
                    className={cn(
                      "flex items-center justify-between rounded-lg border border-border px-2.5 py-1.5 text-xs",
                      active && "border-primary/40 bg-primary/5"
                    )}
                  >
                    <label className="flex items-center gap-2">
                      <Checkbox checked={!!active} onCheckedChange={() => toggleReminder(opt.minutes)} />
                      {opt.label}
                    </label>
                    {active && (
                      <div className="flex gap-1">
                        {(["email", "push"] as const).map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setReminderChannel(opt.minutes, ch)}
                            className={cn(
                              "rounded-md px-1.5 py-0.5 text-[10px] capitalize",
                              active.channel === ch ? "bg-primary text-primary-foreground" : "bg-muted"
                            )}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label>{t("checklist")}</Label>
            <div className="space-y-1.5 rounded-xl border border-border p-2">
              {form.checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-accent">
                  <Checkbox checked={item.done} onCheckedChange={() => toggleChecklistItem(item.id)} />
                  <span className={cn("flex-1 text-sm", item.done && "text-muted-foreground line-through")}>
                    {item.label}
                  </span>
                  <button type="button" onClick={() => removeChecklistItem(item.id)} aria-label="Remove checklist item">
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <Input
                  value={checklistInput}
                  onChange={(e) => setChecklistInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addChecklistItem();
                    }
                  }}
                  placeholder="Add checklist item"
                  className="h-8 text-sm"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addChecklistItem}>
                  Add
                </Button>
              </div>
            </div>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="attachments">{t("attachments")}</Label>
            <Input
              id="attachments"
              type="file"
              multiple
              onChange={(e) => setPendingFiles(Array.from(e.target.files ?? []))}
            />
            {pendingFiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {pendingFiles.map((file, i) => (
                  <div
                    key={`${file.name}-${i}`}
                    className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-border p-1.5"
                  >
                    <div className="relative flex h-16 w-16 items-center justify-center rounded bg-muted">
                      <FileIcon className="h-6 w-6 text-muted-foreground" />
                      <button
                        type="button"
                        onClick={() => setPendingFiles((files) => files.filter((_, idx) => idx !== i))}
                        aria-label={`Remove ${file.name}`}
                        className="absolute -right-1.5 -top-1.5 rounded-full bg-destructive p-0.5 text-destructive-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="max-w-[64px] truncate text-[10px] text-muted-foreground">
                      {file.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {attachmentsLoading && (
              <p className="text-xs text-muted-foreground">Loading attachments...</p>
            )}
            {existingAttachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {existingAttachments.map((a) => {
                  const isImage = a.content_type?.startsWith("image/");
                  return (
                    <div key={a.id} className="flex flex-col items-center gap-1 rounded-lg border border-border p-1.5 hover:bg-accent">
                      <a
                        href={a.signed_url ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={a.file_name}
                        className="relative flex h-16 w-16 items-center justify-center"
                        onClick={(e) => {
                          if (!a.signed_url) e.preventDefault();
                        }}
                      >
                        {isImage && a.signed_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={a.signed_url}
                            alt={a.file_name}
                            className="h-16 w-16 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded bg-muted">
                            <FileIcon className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                      </a>
                      <div className="flex items-center gap-1">
                        <span className="max-w-[52px] truncate text-[10px] text-muted-foreground">
                          {a.file_name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeExistingAttachment(a.id)}
                          aria-label={`Remove ${a.file_name}`}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <Separator />

        <DialogFooter className="items-center sm:justify-between">
          <div>
            {mode === "edit" && (
              <Button type="button" variant="destructive" onClick={handleDelete} disabled={saving}>
                {t("del")}
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              {t("cancel")}
            </Button>
            <Button type="button" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : mode === "create" ? t("addTask") : t("saveChanges")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
