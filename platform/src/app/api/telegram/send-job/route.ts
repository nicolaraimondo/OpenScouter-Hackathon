import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendJobOffer } from "@/lib/telegram/bot";
import { checkJobSlots } from "@/lib/jobs/slots";
import { randomBytes } from "crypto";

/**
 * POST /api/telegram/send-job
 *
 * Sends a specific job's details to the authenticated tester's Telegram.
 * The tester can then accept/decline via inline keyboard in Telegram.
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

  // Get tester profile with telegram_chat_id (use admin to bypass RLS)
  const admin = createAdminClient();
  const { data: testerProfile } = await admin
    .from("tester_profiles")
    .select("id, telegram_chat_id, nd_categories")
    .eq("user_id", user.id)
    .single();

  if (!testerProfile?.telegram_chat_id) {
    return NextResponse.json(
      {
        error:
          "Connect your Telegram first. Go to Settings or open the Latch bot in Telegram.",
      },
      { status: 400 }
    );
  }

  // Look up job from database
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
  const ndCats = (testerProfile.nd_categories as string[]) || [];

  // Check if job still has available slots
  const { available } = await checkJobSlots(admin, job_id);
  if (!available) {
    return NextResponse.json(
      { error: "All tester slots for this job are filled." },
      { status: 409 }
    );
  }

  try {
    // Create a real session in the database (admin bypasses RLS)
    const { data: session, error: sessionError } = await admin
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
      console.error("Latch: session creation failed:", sessionError);
      return NextResponse.json(
        { error: "Could not create session. Please try again." },
        { status: 500 }
      );
    }

    // Generate session token (24h expiry)
    const token = randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await admin.from("session_tokens").insert({
      session_id: session.id,
      token,
      expires_at: expiresAt,
    });

    await sendJobOffer({
      chatId: testerProfile.telegram_chat_id,
      testerName: user.user_metadata?.full_name || "there",
      jobTitle: job.title,
      organizationName: job.organizations?.name || "a client",
      estimatedDuration,
      payAmount: job.pay_per_session / 100,
      sessionId: session.id,
      ndCategory: ndCats[0] || undefined,
    });

    return NextResponse.json({ success: true, sessionId: session.id });
  } catch {
    return NextResponse.json(
      { error: "Failed to send Telegram message. Please try again." },
      { status: 500 }
    );
  }
}
