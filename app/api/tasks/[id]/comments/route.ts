import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

interface RouteParams {
  params: { id: string };
}

/** GET /api/tasks/[id]/comments — list comments for a task, newest last. */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: comments, error } = await supabase
    .from("task_comments")
    .select("*")
    .eq("task_id", params.id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const authorIds = Array.from(new Set((comments ?? []).map((c) => c.author_id).filter(Boolean)));
  let profiles: Pick<Profile, "id" | "full_name">[] = [];
  if (authorIds.length > 0) {
    const { data: profileRows } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", authorIds);
    profiles = profileRows ?? [];
  }

  const enriched = (comments ?? []).map((c) => ({
    ...c,
    author_name: profiles.find((p) => p.id === c.author_id)?.full_name,
  }));

  return NextResponse.json({ data: enriched });
}

/** POST /api/tasks/[id]/comments — add a comment (author is always the caller). */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { body?: string; mentions?: string[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.body || body.body.trim() === "") {
    return NextResponse.json({ error: "Comment body is required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("task_comments")
    .insert({
      task_id: params.id,
      author_id: user.id,
      body: body.body,
      mentions: body.mentions ?? [],
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Best-effort in-app notifications for any @mentioned users.
  if (body.mentions && body.mentions.length > 0) {
    const notifRows = body.mentions.map((mentionedId) => ({
      user_id: mentionedId,
      task_id: params.id,
      type: "mention",
      message: `You were mentioned in a comment on a task.`,
    }));
    await supabase.from("notifications").insert(notifRows);
  }

  return NextResponse.json({ data }, { status: 201 });
}
