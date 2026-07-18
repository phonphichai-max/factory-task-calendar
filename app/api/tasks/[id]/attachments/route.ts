import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: { id: string };
}

const BUCKET = "task-attachments";
const SIGNED_URL_EXPIRY_SECONDS = 60 * 60; // 60 minutes

/** GET /api/tasks/[id]/attachments — list attachments with signed download URLs. */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: attachments, error } = await supabase
    .from("task_attachments")
    .select("*")
    .eq("task_id", params.id)
    .order("uploaded_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const enriched = await Promise.all(
    (attachments ?? []).map(async (attachment) => {
      const { data: signed } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(attachment.file_path, SIGNED_URL_EXPIRY_SECONDS);
      return { ...attachment, signed_url: signed?.signedUrl ?? null };
    })
  );

  return NextResponse.json({ data: enriched });
}

/** POST /api/tasks/[id]/attachments — upload a file (multipart/form-data, field "file"). */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const objectPath = `${params.id}/${Date.now()}-${safeFileName}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(objectPath, arrayBuffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 400 });
  }

  const { data, error: insertError } = await supabase
    .from("task_attachments")
    .insert({
      task_id: params.id,
      file_name: file.name,
      file_path: objectPath,
      file_size: file.size,
      content_type: file.type || "application/octet-stream",
      uploaded_by: user.id,
    })
    .select()
    .single();

  if (insertError) {
    // Roll back the uploaded object if the metadata insert failed.
    await supabase.storage.from(BUCKET).remove([objectPath]);
    return NextResponse.json({ error: insertError.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
