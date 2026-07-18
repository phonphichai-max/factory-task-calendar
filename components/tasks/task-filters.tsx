"use client";

import * as React from "react";
import { X } from "lucide-react";

import { CATEGORIES, DEPARTMENTS, PRIORITIES, STATUSES } from "@/lib/constants";
import type { Profile, TaskFilters as TaskFiltersType } from "@/lib/types";
import { useI18n } from "@/components/layout/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface TaskFiltersProps {
  filters: TaskFiltersType;
  onChange: (filters: TaskFiltersType) => void;
  profiles: Profile[];
}

export function TaskFiltersBar({ filters, onChange, profiles }: TaskFiltersProps) {
  const { t } = useI18n();
  function set<K extends keyof TaskFiltersType>(key: K, value: TaskFiltersType[K]) {
    onChange({ ...filters, [key]: value });
  }

  function clearAll() {
    onChange({
      search: filters.search,
      department: "All",
      owner: "All",
      status: "All",
      priority: "All",
      category: "All",
      dateFrom: null,
      dateTo: null,
    });
  }

  const hasActiveFilters =
    filters.department !== "All" ||
    filters.owner !== "All" ||
    filters.status !== "All" ||
    filters.priority !== "All" ||
    filters.category !== "All" ||
    filters.dateFrom ||
    filters.dateTo;

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{t("department")}</Label>
        <Select value={filters.department} onValueChange={(v) => set("department", v as TaskFiltersType["department"])}>
          <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("allDept")}</SelectItem>
            {DEPARTMENTS.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{t("owner")}</Label>
        <Select value={filters.owner} onValueChange={(v) => set("owner", v)}>
          <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Owners</SelectItem>
            {profiles.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{t("status")}</Label>
        <Select value={filters.status} onValueChange={(v) => set("status", v as TaskFiltersType["status"])}>
          <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("allStatus")}</SelectItem>
            <SelectItem value="Overdue">{t("cOverdue")}</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{t("priority")}</Label>
        <Select value={filters.priority} onValueChange={(v) => set("priority", v as TaskFiltersType["priority"])}>
          <SelectTrigger className="h-9 w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("allPrio")}</SelectItem>
            {PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{t("category")}</Label>
        <Select value={filters.category} onValueChange={(v) => set("category", v as TaskFiltersType["category"])}>
          <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{t("allCat")}</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Date From</Label>
        <Input
          type="date"
          className="h-9 w-36"
          value={filters.dateFrom ?? ""}
          onChange={(e) => set("dateFrom", e.target.value || null)}
        />
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Date To</Label>
        <Input
          type="date"
          className="h-9 w-36"
          value={filters.dateTo ?? ""}
          onChange={(e) => set("dateTo", e.target.value || null)}
        />
      </div>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="gap-1 text-muted-foreground">
          <X className="h-3.5 w-3.5" />
          {t("clearF")}
        </Button>
      )}
    </div>
  );
}
