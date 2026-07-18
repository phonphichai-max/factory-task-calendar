"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { Task } from "@/lib/types";
import { derivedStatusLabel } from "@/lib/utils";
import { useI18n } from "@/components/layout/language-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PIE_PALETTE = [
  "#3B82F6",
  "#EF4444",
  "#F97316",
  "#F59E0B",
  "#22C55E",
  "#14B8A6",
  "#A855F7",
  "#EC4899",
  "#6B7280",
  "#0EA5E9",
  "#84CC16",
];

function tally(items: string[]): { name: string; value: number }[] {
  const map = new Map<string, number>();
  for (const item of items) map.set(item, (map.get(item) ?? 0) + 1);
  return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
}

export interface ChartsSectionProps {
  tasks: Task[];
}

export function ChartsSection({ tasks }: ChartsSectionProps) {
  const { t } = useI18n();
  const byDepartment = React.useMemo(() => tally(tasks.map((t) => t.department)), [tasks]);
  const byStatus = React.useMemo(() => tally(tasks.map((t) => derivedStatusLabel(t))), [tasks]);
  const byPriority = React.useMemo(() => tally(tasks.map((t) => t.priority)), [tasks]);

  const completedVsOverdue = React.useMemo(() => {
    const completed = tasks.filter((t) => t.status === "Completed").length;
    const overdue = tasks.filter((t) => derivedStatusLabel(t) === "Overdue").length;
    const inProgress = tasks.filter((t) => t.status === "In Progress").length;
    return [
      { name: "Completed", value: completed },
      { name: "In Progress", value: inProgress },
      { name: "Overdue", value: overdue },
    ];
  }, [tasks]);

  const weeklyTrend = React.useMemo(() => {
    const now = new Date();
    const buckets: { name: string; tasks: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now);
      start.setDate(now.getDate() - i * 7 - now.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const label = `${start.getMonth() + 1}/${start.getDate()}`;
      const count = tasks.filter((t) => {
        const d = new Date(t.due_date);
        return d >= start && d <= end;
      }).length;
      buckets.push({ name: label, tasks: count });
    }
    return buckets;
  }, [tasks]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle className="text-base">Task Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="department">
            <TabsList>
              <TabsTrigger value="department">{t("byDept")}</TabsTrigger>
              <TabsTrigger value="status">{t("byStatus")}</TabsTrigger>
              <TabsTrigger value="priority">{t("byPriority")}</TabsTrigger>
            </TabsList>
            {[
              { key: "department", data: byDepartment },
              { key: "status", data: byStatus },
              { key: "priority", data: byPriority },
            ].map(({ key, data }) => (
              <TabsContent key={key} value={key}>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                      {data.map((_, i) => (
                        <Cell key={i} fill={PIE_PALETTE[i % PIE_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid hsl(var(--border))",
                        background: "hsl(var(--popover))",
                        color: "hsl(var(--popover-foreground))",
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">{t("compVsOver")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={completedVsOverdue}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--popover))",
                  color: "hsl(var(--popover-foreground))",
                }}
              />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {completedVsOverdue.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.name === "Completed" ? "#22C55E" : entry.name === "Overdue" ? "#EF4444" : "#3B82F6"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("weeklyComp")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={weeklyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--popover))",
                  color: "hsl(var(--popover-foreground))",
                }}
              />
              <Bar dataKey="tasks" fill="#3B82F6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
