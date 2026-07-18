import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { TaskInput } from "@/lib/types";

/**
 * GET /api/tasks
 * Optional query params: department, status, priority, category, owner,
 * search, dateFrom, dateTo. Any combination may be supplied; unsupplied
 * params are ignored (no filter applied).
 */
export async function GET(request: NextRequest) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const department = params.get("department");
  const status = params.get("status");
  const priority = params.get("priority");
  const category = params.get("category");
  const owner = params.get("owner");
  const search = params.get("search");
  const dateFrom = params.get("dateFrom");
  const dateTo = params.get("dateTo");

  let query = supabase.from("tasks").select("*").order("due_date", { ascending: true });

  if (department) query = query.eq("department", department);
  if (status) query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);
  if (category) query = query.eq("category", category);
  if (owner) query = query.eq("owner_id", owner);
  if (dateFrom) query = query.gte("due_date", dateFrom);
  if (dateTo) query = query.lte("due_date", dateTo);
  if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

/**
 * POST /api/tasks
 * Creates a new task. Required fields: title, department, category,
 * owner_id, start_date, due_date, priority.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Partial<TaskInput>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requiredFields: (keyof TaskInput)[] = [
    "title",
    "department",
    "category",
    "owner_id",
    "start_date",
    "due_date",
    "priority",
  ];
  const missing = requiredFields.filter((field) => {
    const value = body[field];
    return value === undefined || value === null || value === "";
  });

  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Missing required field(s): ${missing.join(", ")}` },
      { status: 400 }
    );
  }

  const insertPayload = {
    title: body.title,
    description: body.description ?? null,
    department: body.department,
    category: body.category,
    owner_id: body.owner_id,
    assigned_to: body.assigned_to ?? [],
    start_date: body.start_date,
    due_date: body.due_date,
    due_time: body.due_time ?? null,
    priority: body.priority,
    status: body.status ?? "Not Started",
    progress: body.progress ?? 0,
    estimated_hours: body.estimated_hours ?? null,
    notes: body.notes ?? null,
    location: body.location ?? null,
    repeat_schedule: body.repeat_schedule ?? "None",
    reminders: body.reminders ?? [],
    tags: body.tags ?? [],
    color_label: body.color_label ?? "#3B82F6",
    checklist: body.checklist ?? [],
    is_meeting: body.is_meeting ?? false,
    created_by: user.id,
  };

  const { data, error } = await supabase
    .from("tasks")
    .insert(insertPayload)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
