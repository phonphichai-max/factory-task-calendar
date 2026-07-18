"use client";

import { Search } from "lucide-react";

import { useI18n } from "@/components/layout/language-provider";
import { Input } from "@/components/ui/input";

export interface TaskSearchProps {
  value: string;
  onChange: (value: string) => void;
}

/** Search box that filters client-side by Task Name / Owner / Department /
 * Category / Status / Priority / Date (substring match performed by caller
 * using `matchesTaskSearch` below). */
export function TaskSearch({ value, onChange }: TaskSearchProps) {
  const { t } = useI18n();
  return (
    <div className="relative w-full sm:max-w-sm">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("searchPh")}
        className="pl-9"
        aria-label="Search tasks"
      />
    </div>
  );
}
