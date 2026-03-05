import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/sessions/{id}/feedback
 *
 * Receives post-session feedback from the Chrome extension's feedback overlay.
 * Uses admin client to bypass RLS — extension calls are unauthenticated;
 * session token validation happens upstream in the extension flow.
 *
 * Body: { overall_experience: 1-5, comments?: string, would_repeat?: boolean }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const sessionId = params.id;
  const body = await request.json();
  const { overall_experience, comments, would_repeat } = body;

  if (!overall_experience || overall_experience < 1 || overall_experience > 5) {
    return NextResponse.json(
      { error: "overall_experience (1-5) required" },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();

  // Get tester_id from session
  const { data: session } = await supabase
    .from("sessions")
    .select("tester_id")
    .eq("id", sessionId)
    .single();

  const { error } = await supabase.from("session_feedback").insert({
    session_id: sessionId,
    tester_id: session?.tester_id || null,
    overall_experience,
    comments: comments || null,
    would_repeat: would_repeat ?? null,
  });

  if (error) {
    const status = error.code === "23503" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json({ success: true });
}
