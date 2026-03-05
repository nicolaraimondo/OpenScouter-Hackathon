import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/sessions/{id}/analyze
 *
 * Triggers AI analysis of a completed session via the OpenClaw agent.
 * The OpenClaw agent (kimi-k2.5 via FLock) queries session data via
 * MCP tools and writes insight notes to session_notes.
 *
 * Idempotent: if AI notes already exist, returns them immediately.
 * If OpenClaw is not configured, returns { status: "skipped" }.
 *
 * Body: { token: string }
 * Returns: 202 { status: "analyzing" } or 200 { notes: [...], already_analyzed: true }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const sessionId = params.id;
  const body = await request.json();
  const token = body.token;

  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Validate session token (same pattern as /complete)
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

  // Idempotency guard: if AI notes already exist, return them
  const { data: existingNotes } = await supabase
    .from("session_notes")
    .select(
      "id, session_id, author_type, content, wcag_criterion, severity, timestamp_ms, created_at"
    )
    .eq("session_id", sessionId)
    .eq("author_type", "ai")
    .limit(1);

  if (existingNotes && existingNotes.length > 0) {
    const { data: allNotes } = await supabase
      .from("session_notes")
      .select(
        "id, session_id, author_type, content, wcag_criterion, severity, timestamp_ms, created_at"
      )
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    return NextResponse.json({
      status: "complete",
      notes: allNotes || [],
      already_analyzed: true,
    });
  }

  // Check if OpenClaw is configured
  const gatewayUrl =
    process.env.OPENCLAW_GATEWAY_URL ?? "http://127.0.0.1:18789";
  const hooksToken = process.env.OPENCLAW_HOOKS_TOKEN;

  if (!hooksToken) {
    return NextResponse.json({
      status: "skipped",
      reason: "OpenClaw not configured (OPENCLAW_HOOKS_TOKEN not set)",
    });
  }

  // Fire webhook to OpenClaw Gateway — async, don't await completion
  fetch(`${gatewayUrl}/hooks/agent`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${hooksToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `Analyze the complete accessibility testing session ${sessionId}. Use query-session-events, query-facial-snapshots, and query-voice-segments to fetch ALL data for this session. Correlate by element_selector and timestamp_ms to find accessibility issues. Write 3-8 plain-language notes using insert-session-notes with session_id "${sessionId}".`,
      agentId: "analyst",
      sessionKey: `analyze:session:${sessionId}`,
    }),
  }).catch((err) => {
    console.error("OpenClaw webhook failed:", err);
  });

  return NextResponse.json(
    { status: "analyzing", session_id: sessionId },
    { status: 202 }
  );
}
