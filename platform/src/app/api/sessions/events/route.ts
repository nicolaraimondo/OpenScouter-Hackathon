import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { triggerAnalysis } from "@/lib/openclaw/trigger";

/**
 * POST /api/sessions/events — Batch insert session events from the Latch extension.
 *
 * Receives an array of events (cursor_move, click, rage_click, hover,
 * scroll, navigation, flag, etc.) and inserts them in a single batch.
 *
 * Each event includes element_selector for correlating user interactions
 * with specific page elements.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();
  const body = await request.json();
  const { session_id, events } = body;

  if (!session_id || !Array.isArray(events) || events.length === 0) {
    return NextResponse.json(
      { error: "session_id and events[] required" },
      { status: 400 }
    );
  }

  // Map events to DB rows
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = events.map((evt: any) => ({
    session_id,
    event_type: evt.event_type,
    timestamp_ms: evt.timestamp_ms || Date.now(),
    data: evt.data || {},
    element_selector: evt.element_selector || evt.data?.element_selector || null,
    page_url: evt.page_url || evt.data?.page_url || null,
  }));

  const { error } = await supabase.from("session_events").insert(rows);

  if (error) {
    const status = error.code === "23503" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  // Wake the OpenClaw analyst agent to analyze the latest data
  triggerAnalysis(session_id);

  return NextResponse.json({ success: true, count: rows.length });
}
