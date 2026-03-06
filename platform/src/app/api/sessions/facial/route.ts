import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/sessions/facial — Batch insert DeepFace emotion signals.
 *
 * Receives an array of emotion signals from the DeepFace API, each correlated
 * with the page element the user had their cursor on.
 *
 * Data format per signal:
 * {
 *   timestamp: number (seconds, float),
 *   emotions: { angry, disgust, fear, happy, sad, surprise, neutral },
 *   dominant_emotion: string,
 *   element_selector: string (element under cursor)
 * }
 */
export async function POST(request: NextRequest) {
  const supabase = createAdminClient();
  const body = await request.json();
  const { session_id, signals } = body;

  if (!session_id || !Array.isArray(signals) || signals.length === 0) {
    return NextResponse.json(
      { error: "session_id and signals[] required" },
      { status: 400 }
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = signals.map((s: any) => ({
    session_id,
    timestamp_ms: Math.round(s.timestamp * 1000),
    emotions: s.emotions,
    dominant_emotion: s.dominant_emotion,
    element_selector: s.element_selector || null,
    cursor_position: s.cursor_position || null,
  }));

  const { error } = await supabase.from("facial_snapshots").insert(rows);

  if (error) {
    const status = error.code === "23503" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json({ success: true, count: rows.length });
}
