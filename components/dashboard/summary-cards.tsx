"use client";

import Link from "next/link";
import { addDays, format } from "date-fns";
import {
  AlertTriangle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Factory,
  Flame,
  Users,
} from "lucide-react";

import type { DashboardCounts } from "@/lib/types";
import type { StringKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/layout/language-provider";
import { Card } from "@/components/ui/card";

export interface SummaryCardsProps {
  counts: DashboardCounts;
}

const CARD_DEFS: Array<{
  key: keyof DashboardCounts;
  labelKey: StringKey;
  caption: string;
  icon: typeof CalendarCheck;
  href: (todayIso: string, weekFromNowIso: string) => string;
  accent: string;
}> = [
  {
    key: "todayTasks",
    labelKey: "cToday",
    caption: "Due today across all departments",
    icon: CalendarCheck,
    href: (todayIso) => `/tasks?dateFrom=${todayIso}&dateTo=${todayIso}`,
    accent: "text-blue-600 dark:text-blue-400 bg-blue-500/10",
  },
  {
    key: "overdueTasks",
    labelKey: "cOverdue",
    caption: "Past due date, needs attention",
    icon: AlertTriangle,
    href: () => "/tasks?status=Overdue",
    accent: "text-red-600 dark:text-red-400 bg-red-500/10",
  },
  {
    key: "dueThisWeek",
    labelKey: "cWeek",
    caption: "Coming due in the next 7 days",
    icon: CalendarClock,
    href: (todayIso, weekFromNowIso) => `/tasks?dateFrom=${todayIso}&dateTo=${weekFromNowIso}`,
    accent: "text-orange-600 dark:text-orange-400 bg-orange-500/10",
  },
  {
    key: "completedTasks",
    labelKey: "cCompleted",
    caption: "Finished tasks (all time)",
    icon: CheckCircle2,
    href: () => "/tasks?status=Completed",
    accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  },
  {
    key: "highPriorityTasks",
    labelKey: "cHigh",
    caption: "Critical & High priority open tasks",
    icon: Flame,
    href: () => "/tasks?priority=Critical,High",
    accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
  },
  {
    key: "upcomingMeetings",
    labelKey: "cMeetings",
    caption: "Scheduled in the next 14 days",
    icon: Users,
    href: () => "/tasks?category=Meeting",
    accent: "text-purple-600 dark:text-purple-400 bg-purple-500/10",
  },
  {
    key: "productionFollowUp",
    labelKey: "cProduction",
    caption: "Open production tasks",
    icon: Factory,
    href: () => "/tasks?category=Production",
    accent: "text-teal-600 dark:text-teal-400 bg-teal-500/10",
  },
  {
    key: "customerProjects",
    labelKey: "cCustomers",
    caption: "Active customer / project work",
    icon: ClipboardList,
    href: () => "/tasks?category=Customer,Project",
    accent: "text-pink-600 dark:text-pink-400 bg-pink-500/10",
  },
];

export function SummaryCards({ counts }: SummaryCardsProps) {
  const { t } = useI18n();
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const weekFromNowIso = format(addDays(new Date(), 7), "yyyy-MM-dd");
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {CARD_DEFS.map((def) => {
        const Icon = def.icon;
        return (
          <Link key={def.key} href={def.href(todayIso, weekFromNowIso)}>
            <Card className="group h-full p-5 transition-transform hover:-translate-y-0.5 hover:shadow-soft-lg">
              <div className="flex items-start justify-between">
                <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", def.accent)}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight">{counts[def.key]}</p>
              <p className="text-sm font-medium text-foreground">{t(def.labelKey)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{def.caption}</p>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
