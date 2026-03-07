import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkJobSlots } from "@/lib/jobs/slots";

/**
 * POST /api/whatsapp/send-job
 *
 * Queues a job notification for WhatsApp delivery via OpenClaw.
 *
 * Instead of calling OpenClaw directly, this inserts a row into
 * `whatsapp_job_queue`. The OpenClaw agent on Mac mini polls this
 * table every 30s via Composio's Supabase MCP tools and sends
 * the WhatsApp message.
 *
 * Body: { job_id: string }
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { job_id } = body;

  if (!job_id) {
    return NextResponse.json({ error: "job_id required" }, { status: 400 });
  }

  const supabase = createClient();

  // Get authenticated user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Get tester profile with whatsapp_number
  const { data: testerProfile } = await supabase
    .from("tester_profiles")
    .select("id, whatsapp_number, nd_categories")
    .eq("user_id", user.id)
    .single();

  if (!testerProfile?.whatsapp_number) {
    return NextResponse.json(
      {
        error:
          "Connect your WhatsApp first. Go to Settings and add your phone number.",
      },
      { status: 400 }
    );
  }

  // Look up job from database
  const admin = createAdminClient();
  const { data: job } = await admin
    .from("jobs")
    .select("*, organizations(name)")
    .eq("id", job_id)
    .single();

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const tasks = (job.tasks as { id: string; title: string; description: string }[]) || [];
  const estimatedDuration = Math.ceil(tasks.length * 2.5) || 20;

  // Check if job still has available slots
  const { available } = await checkJobSlots(admin, job_id);
  if (!available) {
    return NextResponse.json(
      { error: "All tester slots for this job are filled." },
      { status: 409 }
    );
  }

  try {
    // Create a real session in the database
    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .insert({
        job_id: job_id,
        tester_id: user.id,
        status: "scheduled",
        target_url: job.target_url,
      })
      .select("id")
      .single();

    if (sessionError || !session) {
      console.error("[whatsapp/send-job] session creation failed:", sessionError);
      return NextResponse.json(
        { error: "Could not create session. Please try again." },
        { status: 500 }
      );
    }

    // Insert into whatsapp_job_queue — OpenClaw agent picks this up via Composio
    const { error: queueError } = await admin
      .from("whatsapp_job_queue")
      .insert({
        session_id: session.id,
        tester_id: testerProfile.id,
        whatsapp_number: testerProfile.whatsapp_number,
        job_title: job.title,
        pay_amount: job.pay_per_session / 100,
        estimated_duration: estimatedDuration,
        status: "pending",
      });

    if (queueError) {
      console.error("[whatsapp/send-job] queue insert failed:", queueError);
      return NextResponse.json(
        { error: "Could not queue WhatsApp notification. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      sessionId: session.id,
      message: "Job queued for WhatsApp delivery. The tester will receive it within 30 seconds.",
    });
  } catch (err) {
    console.error("[whatsapp/send-job] unexpected error:", err);
    return NextResponse.json(
      { error: "Failed to queue WhatsApp notification. Please try again." },
      { status: 500 }
    );
  }
}
