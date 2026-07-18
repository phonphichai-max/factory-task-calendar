import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DEPARTMENTS } from "@/lib/constants";
import type { Task } from "@/lib/types";

type ReportType =
  | "completed"
  | "late"
  | "overdue"
  | "department-performance"
  | "monthly-summary"
  | "employee-performance";

type ExportFormat = "csv" | "json";

/** Converts an array of flat objects into a CSV string (handles quoting). */
function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const str = value === null || value === undefined ? "" : String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(",")),
  ];
  return lines.join("\n");
}

function csvResponse(rows: Record<string, unknown>[], filename: string) {
  const csv = toCsv(rows);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function GET(request: NextRequest) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const type = params.get("type") as ReportType | null;
  const format = (params.get("format") as ExportFormat | null) ?? "json";

  if (!type) {
    return NextResponse.json({ error: "Missing required query param: type" }, { status: 400 });
  }

  const { data: tasks, error } = await supabase.from("tasks").select("*");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const allTasks = (tasks ?? []) as Task[];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isOverdue = (t: Task) =>
    t.status !== "Completed" && t.status !== "Cancelled" && new Date(t.due_date) < today;

  let rows: Record<string, unknown>[] = [];
  let filename = `report-${type}.${format}`;

  switch (type) {
    case "completed": {
      rows = allTasks
        .filter((t) => t.status === "Completed")
        .map((t) => ({
          id: t.id,
          title: t.title,
          department: t.department,
          category: t.category,
          priority: t.priority,
          due_date: t.due_date,
          completed_progress: t.progress,
        }));
      break;
    }

    case "late":
    case "overdue": {
      rows = allTasks.filter(isOverdue).map((t) => ({
        id: t.id,
        title: t.title,
        department: t.department,
        category: t.category,
        priority: t.priority,
        status: t.status,
        due_date: t.due_date,
        days_overdue: Math.floor(
          (today.getTime() - new Date(t.due_date).getTime()) / (1000 * 60 * 60 * 24)
        ),
      }));
      break;
    }

    case "department-performance": {
      rows = DEPARTMENTS.map((dept) => {
        const deptTasks = allTasks.filter((t) => t.department === dept);
        const completed = deptTasks.filter((t) => t.status === "Completed").length;
        const overdue = deptTasks.filter(isOverdue).length;
        const total = deptTasks.length;
        return {
          department: dept,
          total_tasks: total,
          completed_tasks: completed,
          overdue_tasks: overdue,
          completion_rate: total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0,
        };
      }).filter((r) => r.total_tasks > 0);
      break;
    }

    case "monthly-summary": {
      const byMonth = new Map<string, { total: number; completed: number; overdue: number }>();
      for (const t of allTasks) {
        const monthKey = t.due_date.slice(0, 7); // YYYY-MM
        const entry = byMonth.get(monthKey) ?? { total: 0, completed: 0, overdue: 0 };
        entry.total += 1;
        if (t.status === "Completed") entry.completed += 1;
        if (isOverdue(t)) entry.overdue += 1;
        byMonth.set(monthKey, entry);
      }
      rows = Array.from(byMonth.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, stats]) => ({
          month,
          total_tasks: stats.total,
          completed_tasks: stats.completed,
          overdue_tasks: stats.overdue,
          completion_rate: stats.total > 0 ? Number(((stats.completed / stats.total) * 100).toFixed(1)) : 0,
        }));
      break;
    }

    case "employee-performance": {
      // owner/assigned_to are free-text names now (no account/profile behind
      // them), so performance is grouped by whichever name string appears on
      // each task rather than a joined profiles table.
      const names = new Set<string>();
      for (const t of allTasks) {
        if (t.owner) names.add(t.owner);
        for (const a of t.assigned_to ?? []) names.add(a);
      }

      rows = Array.from(names)
        .map((name) => {
          const owned = allTasks.filter((t) => t.owner === name || t.assigned_to?.includes(name));
          const completed = owned.filter((t) => t.status === "Completed").length;
          const overdue = owned.filter(isOverdue).length;
          const total = owned.length;
          return {
            employee: name,
            total_tasks: total,
            completed_tasks: completed,
            overdue_tasks: overdue,
            completion_rate: total > 0 ? Number(((completed / total) * 100).toFixed(1)) : 0,
          };
        })
        .filter((r) => r.total_tasks > 0)
        .sort((a, b) => b.total_tasks - a.total_tasks);
      break;
    }

    default:
      return NextResponse.json({ error: `Unknown report type: ${type}` }, { status: 400 });
  }

  if (format === "csv") {
    return csvResponse(rows, filename);
  }

  return NextResponse.json({ data: rows });
}
