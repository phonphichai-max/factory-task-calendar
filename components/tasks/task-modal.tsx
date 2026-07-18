"use client";

import * as React from "react";
import { X } from "lucide-react";

import {
  CATEGORIES,
  COLOR_LABELS,
  DEPARTMENTS,
  PRIORITIES,
  REMINDER_OFFSETS,
  REPEAT_SCHEDULES,
  STATUSES,
} from "@/lib/constants";
import type { ChecklistItem, Profile, Task, TaskInput, TaskReminder } from "@/lib/types";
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
  owner_id: "",
  assigned_to: [],
  start_date: new Date().toISOString().slice(0, 10),
  due_date: new Date().toISOString().slice(0, 10),
  due_time: null,
  priority: "Medium",
  status: "Not Started",
  progress: 0,
  estimated_hours: null,
  notes: "",
  location: "",
  repeat_schedule: "None",
  reminders: [],
  tags: [],
  color_label: COLOR_LABELS[0].value,
  checklist: [],
  is_meeting: false,
};

export interface TaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  task?: Task | null;
  profiles: Profile[];
  defaultDate?: string;
  onSaved?: (task: Task) => void;
  onDeleted?: (taskId: string) => void;
}

type FormErrors = Partial<Record<"title" | "department" | "category" | "owner_id" | "start_date" | "due_date" | "priority", string>>;

export function TaskModal({
  open,
  onOpenChange,
  mode,
  task,
  profiles,
  defaultDate,
  onSaved,
  onDeleted,
}: TaskModalProps) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [form, setForm] = React.useState<TaskInput>(EMPTY_TASK);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [saving, setSaving] = React.useState(false);
  const [tagInput, setTagInput] = React.useState("");
  const [checklistInput, setChecklistInput] = React.useState("");
  const [pendingFiles, setPendingFiles] = React.useState<File[]>([]);

  React.useEffect(() => {
    if (!open) return;
    if (mode === "edit" && task) {
      const { id, created_at, updated_at, created_by, owner_name, assigned_names, attachments, comments, ...rest } = task;
      setForm(rest);
    } else {
      setForm({
        ...EMPTY_TASK,
        start_date: defaultDate ?? EMPTY_TASK.start_date,
        due_date: defaultDate ?? EMPTY_TASK.due_date,
        owner_id: profiles[0]?.id ?? "",
      });
    }
    setErrors({});
    setTagInput("");
    setChecklistInput("");
    setPendingFiles([]);
  }, [open, mode, task, defaultDate, profiles]);

  function update<K extends keyof TaskInput>(key: K, value: TaskInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate(): boolean {
    const next: FormErrors = {};
    if (!form.title.trim()) next.title = "Title is required";
    if (!form.department) next.department = "Department is required";
    if (!form.category) next.category = "Category is required";
    if (!form.owner_id) next.owner_id = "Owner is required";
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

  function toggleAssignee(id: string) {
    const set = new Set(form.assigned_to);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    update("assigned_to", Array.from(set));
  }

  function addTag() {
    const val = tagInput.trim();
    if (val && !form.tags.includes(val)) {
      update("tags", [...form.tags, val]);
    }
    setTagInput("");
  }

  function removeTag(t: string) {
    update("tags", form.tags.filter((x) => x !== t));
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
            <Label>{t("owner")} *</Label>
            <Select value={form.owner_id} onValueChange={(v) => update("owner_id", v)}>
              <SelectTrigger aria-invalid={!!errors.owner_id}>
                <SelectValue placeholder="Select owner" />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
            <Label>{t("assignedTo")}</Label>
            <div className="max-h-32 overflow-y-auto scrollbar-thin rounded-xl border border-border p-2">
              {profiles.length === 0 && <p className="text-xs text-muted-foreground">No team members loaded.</p>}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {profiles.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-xs hover:bg-accent">
                    <Checkbox
                      checked={form.assigned_to.includes(p.id)}
                      onCheckedChange={() => toggleAssignee(p.id)}
                    />
                    {p.full_name}
                  </label>
                ))}
              </div>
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
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" value={form.notes ?? ""} onChange={(e) => update("notes", e.target.value)} rows={2} />
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label>Color Label</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_LABELS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => update("color_label", c.value)}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition-transform hover:scale-110",
                    form.color_label === c.value ? "border-foreground" : "border-transparent"
                  )}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                  aria-label={`Color ${c.name}`}
                />
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="tags">{t("tags")}</Label>
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-input p-2">
              {form.tags.map((t) => (
                <Badge key={t} variant="secondary" className="gap-1">
                  {t}
                  <button type="button" onClick={() => removeTag(t)} aria-label={`Remove tag ${t}`}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <input
                id="tags"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Type and press Enter"
                className="min-w-[8rem] flex-1 border-0 bg-transparent p-1 text-sm outline-none"
              />
            </div>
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
              <p className="text-xs text-muted-foreground">
                {pendingFiles.length} file(s) will upload after save.
              </p>
            )}
            {task?.attachments && task.attachments.length > 0 && (
              <ul className="text-xs text-muted-foreground">
                {task.attachments.map((a) => (
                  <li key={a.id}>{a.file_name}</li>
                ))}
              </ul>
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
