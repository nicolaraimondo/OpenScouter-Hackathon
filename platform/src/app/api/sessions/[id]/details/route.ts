import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

/**
 * GET /api/sessions/{id}/details?token={token}
 *
 * Returns session details needed by the Chrome extension to start a session.
 * Authenticated via session token (not Supabase auth).
 *
 * Returns: job_title, tasks, target_url, pay_amount, estimated_duration,
 *          session_id, tester_name
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const sessionId = params.id;
  const token = request.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json(
      { error: "Token required" },
      { status: 401, headers: corsHeaders }
    );
  }

  const supabase = createAdminClient();

  // Validate token
  const { data: tokenRow, error: tokenError } = await supabase
    .from("session_tokens")
    .select("id, session_id, expires_at, used_at")
    .eq("token", token)
    .eq("session_id", sessionId)
    .single();

  if (tokenError || !tokenRow) {
    return NextResponse.json(
      { error: "Invalid or expired token" },
      { status: 401, headers: corsHeaders }
    );
  }

  if (new Date(tokenRow.expires_at) < new Date()) {
    return NextResponse.json(
      { error: "Token expired" },
      { status: 401, headers: corsHeaders }
    );
  }

  // Mark token as used (but don't invalidate — allow re-fetches)
  if (!tokenRow.used_at) {
    await supabase
      .from("session_tokens")
      .update({ used_at: new Date().toISOString() })
      .eq("id", tokenRow.id);
  }

  // Fetch session with job details
  const { data: session, error: sessionError } = await supabase
    .from("sessions")
    .select(`
      id,
      target_url,
      status,
      tester_id,
      jobs (
        title,
        description,
        target_url,
        tasks,
        pay_per_session,
        organizations (name)
      ),
      profiles:tester_id (full_name)
    `)
    .eq("id", sessionId)
    .single();

  if (sessionError || !session) {
    return NextResponse.json(
      { error: "Session not found" },
      { status: 404, headers: corsHeaders }
    );
  }

  const job = session.jobs as unknown as Record<string, unknown> | null;
  const tester = session.profiles as unknown as Record<string, unknown> | null;
  const tasks = Array.isArray(job?.tasks) ? (job.tasks as unknown[]) : [];

  return NextResponse.json({
    session_id: session.id,
    job_title: (job?.title as string) || "Accessibility Test",
    job_description: (job?.description as string) || "",
    target_url: session.target_url || (job?.target_url as string) || "",
    tasks,
    pay_amount: (job?.pay_per_session as number) || null,
    estimated_duration: Math.ceil(tasks.length * 2.5) || 20,
    organization_name: ((job?.organizations as unknown as Record<string, unknown>)?.name as string) || "",
    tester_name: (tester?.full_name as string) || "",
    status: session.status,
  }, { headers: corsHeaders });
}
