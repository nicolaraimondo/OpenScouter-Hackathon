import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/sessions/{id}/complete
 *
 * Marks a session as completed. Called by the Chrome extension when
 * the tester clicks "End" on the toolbar.
 *
 * Body: { duration_seconds: number }
 *
 * Updates: session status → completed, ended_at, duration_seconds
 * Creates: payout record (status: pending)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const sessionId = params.id;
  const body = await request.json();
  const durationSeconds = body.duration_seconds || 0;
  const token = body.token;

  if (!token) {
    return NextResponse.json({ error: "Token required" }, { status: 401 });
  }

  const supabase = createClient();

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

  // Update session status
  const { data: session, error: updateError } = await supabase
    .from("sessions")
    .update({
      status: "completed",
      ended_at: new Date().toISOString(),
      duration_seconds: durationSeconds,
    })
    .eq("id", sessionId)
    .select("id, tester_id, job_id, jobs(pay_per_session)")
    .single();

  if (updateError) {
    const status = updateError.code === "PGRST116" ? 404 : 500;
    return NextResponse.json({ error: updateError.message }, { status });
  }

  // Create payout record
  const jobs = session.jobs as unknown as Record<string, unknown> | null;
  const payAmount = jobs?.pay_per_session as number | undefined;
  if (payAmount && session.tester_id) {
    await supabase.from("payouts").insert({
      tester_id: session.tester_id,
      session_id: sessionId,
      amount: payAmount,
      currency: "GBP",
      status: "pending",
    });
  }

  return NextResponse.json({
    success: true,
    session_id: sessionId,
    status: "completed",
    duration_seconds: durationSeconds,
    payout_amount: payAmount || null,
  });
}
