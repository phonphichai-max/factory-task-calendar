import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

interface RouteParams {
  params: { id: string };
}

/** GET /api/tasks/[id] — fetch a single task, joined with comment/activity author names. */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: task, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error) {
    const status = error.code === "PGRST116" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  const [{ data: comments }, { data: attachments }, { data: activity }] = await Promise.all([
    supabase.from("task_comments").select("*").eq("task_id", params.id).order("created_at", { ascending: true }),
    supabase.from("task_attachments").select("*").eq("task_id", params.id).order("uploaded_at", { ascending: false }),
    supabase.from("task_activity_log").select("*").eq("task_id", params.id).order("created_at", { ascending: false }),
  ]);

  // Comments/activity log still track the real anonymous session that acted
  // (author_id/actor_id, separate from the free-text owner/assigned_to), so
  // look up display names for those specifically.
  const actorIds = Array.from(
    new Set(
      [...(comments ?? []).map((c) => c.author_id), ...(activity ?? []).map((a) => a.actor_id)].filter(Boolean)
    )
  );

  let actors: Pick<Profile, "id" | "full_name">[] = [];
  if (actorIds.length > 0) {
    const { data: actorRows } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", actorIds);
    actors = actorRows ?? [];
  }

  const nameFor = (id: string | null) => actors.find((p) => p.id === id)?.full_name;

  const enriched = {
    ...task,
    comments: (comments ?? []).map((c) => ({ ...c, author_name: nameFor(c.author_id) })),
    attachments: attachments ?? [],
    activity_log: (activity ?? []).map((a) => ({ ...a, actor_name: nameFor(a.actor_id) })),
  };

  return NextResponse.json({ data: enriched });
}

/** PATCH /api/tasks/[id] — partial update (status, progress, dates, full edit, etc). */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Strip fields that must never be client-writable directly.
  const { id: _id, created_at, created_by, ...updatePayload } = body as Record<string, unknown>;
  void _id;
  void created_at;
  void created_by;

  const { data, error } = await supabase
    .from("tasks")
    .update(updatePayload)
    .eq("id", params.id)
    .select()
    .single();

  if (error) {
    const status = error.code === "PGRST116" ? 404 : 400;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json({ data });
}

/** DELETE /api/tasks/[id] */
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // RLS silently filters rows the caller isn't allowed to delete rather than
  // erroring, so a blocked delete would otherwise look identical to success
  // (0 rows affected, no error). Chaining .select() lets us tell the two apart.
  const { data, error } = await supabase.from("tasks").delete().eq("id", params.id).select("id");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json(
      { error: "Task not found or you don't have permission to delete it" },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { id: params.id } });
}
