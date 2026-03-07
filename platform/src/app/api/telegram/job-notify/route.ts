import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendJobOffer } from "@/lib/telegram/bot";
import { checkJobSlots } from "@/lib/jobs/slots";
import { randomBytes } from "crypto";

/**
 * POST /api/telegram/job-notify
 *
 * Called when a client publishes a job. Finds matching testers by
 * nd_categories, creates sessions + tokens, and sends Telegram messages.
 *
 * Body: { job_id: string }
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();

  // Auth check — only authenticated users can trigger job notifications
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { job_id } = body;

  if (!job_id) {
    return NextResponse.json({ error: "job_id required" }, { status: 400 });
  }

  // Fetch job details
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("*, organizations(name)")
    .eq("id", job_id)
    .single();

  if (jobError || !job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Find matching testers by nd_categories overlap
  const requiredCategories = job.required_nd_categories || [];
  const { data: testers, error: testerError } = await supabase
    .from("tester_profiles")
    .select("id, profiles(id, full_name), telegram_chat_id, nd_categories")
    .not("telegram_chat_id", "is", null);

  if (testerError || !testers?.length) {
    return NextResponse.json({
      success: true,
      message: "No matching testers found",
      notified: 0,
    });
  }

  // Filter testers whose nd_categories overlap with job requirements
  const matchingTesters = requiredCategories.length > 0
    ? testers.filter((t: Record<string, unknown>) => {
        const testerCats = (t.nd_categories as string[]) || [];
        return testerCats.some((cat: string) => requiredCategories.includes(cat));
      })
    : testers; // If no specific categories required, notify all

  const tasks = job.tasks || [];
  const estimatedDuration = Math.ceil(tasks.length * 2.5) || 20;
  const results: Array<{ tester_id: string; status: string }> = [];

  for (const tester of matchingTesters) {
    const profile = tester.profiles as unknown as Record<string, unknown> | null;
    const testerId = (profile?.id as string) || tester.id;

    // Check if already notified
    const { data: existing } = await supabase
      .from("job_notifications")
      .select("id")
      .eq("job_id", job_id)
      .eq("tester_id", testerId)
      .single();

    if (existing) {
      results.push({ tester_id: testerId, status: "already_notified" });
      continue;
    }

    // Check if job still has available slots
    const { available } = await checkJobSlots(supabase, job_id);
    if (!available) {
      results.push({ tester_id: testerId, status: "slots_full" });
      break;
    }

    // Create a session for this tester
    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .insert({
        job_id: job_id,
        tester_id: testerId,
        status: "scheduled",
        target_url: job.target_url,
      })
      .select("id")
      .single();

    if (sessionError || !session) {
      results.push({ tester_id: testerId, status: "session_creation_failed" });
      continue;
    }

    // Generate session token (24h expiry)
    const token = randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await supabase.from("session_tokens").insert({
      session_id: session.id,
      token,
      expires_at: expiresAt,
    });

    // Send Telegram message
    try {
      const ndCats = (tester.nd_categories as string[]) || [];
      await sendJobOffer({
        chatId: tester.telegram_chat_id as string,
        testerName: (profile?.full_name as string) || "there",
        jobTitle: job.title,
        organizationName: ((job.organizations as Record<string, unknown>)?.name as string) || "a client",
        estimatedDuration,
        payAmount: job.pay_per_session || 0,
        sessionId: session.id,
        ndCategory: ndCats[0] || undefined,
      });

      // Record notification
      await supabase.from("job_notifications").insert({
        job_id: job_id,
        tester_id: testerId,
        channel: "telegram",
        status: "sent",
      });

      results.push({ tester_id: testerId, status: "sent" });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      results.push({ tester_id: testerId, status: `send_failed: ${errMsg}` });
    }
  }

  return NextResponse.json({
    success: true,
    job_id,
    notified: results.filter((r) => r.status === "sent").length,
    results,
  });
}
