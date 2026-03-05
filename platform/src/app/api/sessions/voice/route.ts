import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/sessions/voice — Batch insert voice transcript segments.
 *
 * Receives think-aloud transcript segments from the Latch extension.
 * Each segment is correlated with the page element the tester was
 * interacting with at the start and end of the segment.
 *
 * Data format per segment:
 * {
 *   timestamp_start_ms: number,
 *   timestamp_end_ms: number,
 *   transcript: string,
 *   sentiment: string | null (computed later by Agent 2),
 *   confidence: number (0-1),
 *   element_selector_start: string,
 *   element_selector_end: string,
 *   cursor_position_start: { x, y },
 *   cursor_position_end: { x, y },
 *   page_url: string
 * }
 */
export async function POST(request: NextRequest) {
  const supabase = createAdminClient();
  const body = await request.json();
  const { session_id, segments } = body;

  if (!session_id || !Array.isArray(segments) || segments.length === 0) {
    return NextResponse.json(
      { error: "session_id and segments[] required" },
      { status: 400 }
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = segments.map((s: any) => ({
    session_id,
    timestamp_start_ms: s.timestamp_start_ms,
    timestamp_end_ms: s.timestamp_end_ms,
    transcript: s.transcript,
    sentiment: s.sentiment || null,
    confidence: s.confidence || 0.5,
    element_selector_start: s.element_selector_start || null,
    element_selector_end: s.element_selector_end || null,
    cursor_position_start: s.cursor_position_start || null,
    cursor_position_end: s.cursor_position_end || null,
    page_url: s.page_url || null,
  }));

  const { error } = await supabase.from("voice_segments").insert(rows);

  if (error) {
    const status = error.code === "23503" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json({ success: true, count: rows.length });
}
