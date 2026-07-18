import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: { id: string; attachmentId: string };
}

const BUCKET = "task-attachments";

/** DELETE /api/tasks/[id]/attachments/[attachmentId] — remove one attachment
 * (both the storage object and its metadata row). */
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: attachment, error: fetchError } = await supabase
    .from("task_attachments")
    .select("id, file_path")
    .eq("id", params.attachmentId)
    .eq("task_id", params.id)
    .single();

  if (fetchError || !attachment) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }

  const { error: deleteRowError } = await supabase
    .from("task_attachments")
    .delete()
    .eq("id", params.attachmentId);

  if (deleteRowError) {
    return NextResponse.json({ error: deleteRowError.message }, { status: 400 });
  }

  await supabase.storage.from(BUCKET).remove([attachment.file_path]);

  return NextResponse.json({ data: { id: params.attachmentId } });
}
