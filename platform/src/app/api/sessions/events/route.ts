import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/sessions/events — Batch insert session events from the Latch extension.
 *
 * Receives an array of events (cursor_move, click, rage_click, hover,
 * scroll, navigation, flag, etc.) and inserts them in a single batch.
 *
 * Optionally accepts `nd_profile` and `extension_id` for browse-mode sessions.
 * When present, upserts into extension_profiles table for ML data labeling.
 *
 * Uses admin client (bypasses RLS) because the extension sends requests
 * from a service worker without Supabase auth cookies.
 */

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const supabase = createAdminClient();
  const body = await request.json();
  const { session_id, events, nd_profile, extension_id } = body;

  if (!session_id || !Array.isArray(events) || events.length === 0) {
    return NextResponse.json(
      { error: "session_id and events[] required" },
      { status: 400 }
    );
  }

  // --- Handle extension ND profile (browse mode ML labeling) ---
  if (nd_profile && extension_id) {
    try {
      const profileData = {
        extension_id,
        nd_categories: nd_profile.nd_categories || [],
        assistive_tech: nd_profile.assistive_tech || [],
        updated_at: new Date().toISOString(),
      };

      // Upsert: update if extension_id exists, insert if new
      const { error: profileError } = await supabase
        .from("extension_profiles")
        .upsert(profileData, { onConflict: "extension_id" });

      if (profileError) {
        // Log but don't fail the event insert — ND profile is optional
        console.warn("Extension profile upsert failed:", profileError.message);
      }

      // Also tag the session metadata with the extension_id for ML joins
      await supabase
        .from("sessions")
        .update({
          // Store extension_id in a way the ML pipeline can find it
          // Using the transcript field temporarily (browse sessions don't have transcripts)
          // TODO: Add proper extension_id column to sessions table
          transcript: JSON.stringify({ extension_id, nd_profile_attached: true }),
        })
        .eq("id", session_id)
        .is("transcript", null);
    } catch (err) {
      console.warn("ND profile handling failed:", err);
    }
  }

  // --- Map events to DB rows ---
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

  return NextResponse.json({ success: true, count: rows.length });
}
