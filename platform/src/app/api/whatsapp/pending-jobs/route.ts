import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/whatsapp/pending-jobs
 *
 * Returns pending WhatsApp job queue items for the OpenClaw agent to process.
 * The agent polls this endpoint every 30s via a cron job.
 *
 * Auth: Bearer token (OPENCLAW_API_TOKEN)
 */
export async function GET(request: NextRequest) {
  // Validate Bearer token
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");

  if (!token || token !== process.env.OPENCLAW_API_TOKEN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();

    const { data: jobs, error } = await supabase
      .from("whatsapp_job_queue")
      .select("id, session_id, whatsapp_number, job_title, pay_amount, estimated_duration")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(10);

    if (error) {
      console.error("[whatsapp/pending-jobs] query failed:", error);
      return NextResponse.json({ error: "Failed to fetch jobs" }, { status: 500 });
    }

    return NextResponse.json({ jobs: jobs || [] });
  } catch (err) {
    console.error("[whatsapp/pending-jobs] unexpected error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
