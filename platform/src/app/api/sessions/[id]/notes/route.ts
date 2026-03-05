import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/sessions/{id}/notes?token=xxx
 *
 * Returns all session_notes for a session, ordered by created_at ascending.
 * Called by the Chrome extension at end-of-session to show the tester
 * what the AI found. Authenticated via session token.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const sessionId = params.id;
  const token = request.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Validate session token (same pattern as /complete and /details)
  const { data: tokenRow, error: tokenError } = await supabase
    .from("session_tokens")
    .select("id, session_id, expires_at")
    .eq("token", token)
    .eq("session_id", sessionId)
    .single();

  if (tokenError || !tokenRow) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  if (new Date(tokenRow.expires_at) < new Date()) {
    return NextResponse.json({ error: "Token expired" }, { status: 401 });
  }

  // Fetch all notes for this session
  const { data: notes, error: notesError } = await supabase
    .from("session_notes")
    .select(
      "id, session_id, author_type, content, wcag_criterion, severity, timestamp_ms, created_at"
    )
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });

  if (notesError) {
    return NextResponse.json({ error: notesError.message }, { status: 500 });
  }

  return NextResponse.json({ notes: notes || [] });
}

/**
 * PATCH /api/sessions/{id}/notes
 *
 * Bulk update existing notes and/or insert new tester notes.
 * Called by the Chrome extension when the tester confirms their review.
 *
 * Body: {
 *   token: string,
 *   updates: Array<{ id: string, content: string }>,
 *   additions: Array<{ content: string, severity?: string }>
 * }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const sessionId = params.id;
  const body = await request.json();
  const { token, updates, additions } = body;

  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Validate session token
  const { data: tokenRow, error: tokenError } = await supabase
    .from("session_tokens")
    .select("id, session_id, expires_at")
    .eq("token", token)
    .eq("session_id", sessionId)
    .single();

  if (tokenError || !tokenRow) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  if (new Date(tokenRow.expires_at) < new Date()) {
    return NextResponse.json({ error: "Token expired" }, { status: 401 });
  }

  const errors: string[] = [];

  // Process updates (edit content of existing notes)
  if (Array.isArray(updates) && updates.length > 0) {
    for (const upd of updates) {
      if (!upd.id || !upd.content) continue;
      const { error } = await supabase
        .from("session_notes")
        .update({ content: upd.content })
        .eq("id", upd.id)
        .eq("session_id", sessionId); // Safety: only update notes for this session
      if (error) errors.push(`Update ${upd.id}: ${error.message}`);
    }
  }

  // Process additions (new tester notes)
  if (Array.isArray(additions) && additions.length > 0) {
    const rows = additions
      .filter((a: { content: string }) => a.content?.trim())
      .map((a: { content: string; severity?: string; timestamp_ms?: number }) => ({
        session_id: sessionId,
        author_type: "tester" as const,
        content: a.content.trim(),
        wcag_criterion: null,
        severity: a.severity || "info",
        timestamp_ms: a.timestamp_ms || null,
      }));

    if (rows.length > 0) {
      const { error } = await supabase.from("session_notes").insert(rows);
      if (error) errors.push(`Insert: ${error.message}`);
    }
  }

  if (errors.length > 0) {
    return NextResponse.json({ success: false, errors }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
