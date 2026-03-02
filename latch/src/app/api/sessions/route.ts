import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/sessions — Receive session events from the Latch extension
 *
 * Hot path: called on every user interaction during a live session.
 * Relies on FK constraint (session_events.session_id) to reject invalid IDs.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();

  const body = await request.json();
  const { session_id, event_type, timestamp_ms, data, element_selector, page_url } = body;

  if (!session_id || !event_type) {
    return NextResponse.json(
      { error: "session_id and event_type required" },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("session_events").insert({
    session_id,
    event_type,
    timestamp_ms: timestamp_ms || Date.now(),
    data: data || {},
    element_selector: element_selector || null,
    page_url: page_url || null,
  });

  if (error) {
    // FK violation = invalid session_id; other errors = server issue
    const status = error.code === "23503" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json({ success: true });
}
