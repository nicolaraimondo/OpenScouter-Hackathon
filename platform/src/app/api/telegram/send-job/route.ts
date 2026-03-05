import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendJobOffer } from "@/lib/telegram/bot";
import { MOCK_TESTS } from "@/lib/mock-data";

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

  // Get tester profile with telegram_chat_id
  const { data: testerProfile } = await supabase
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

  // Look up job from mock data (hackathon — no real DB jobs yet)
  const job = MOCK_TESTS.find((t) => t.id === job_id);

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Build session link (for hackathon, link to the job board)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3002";
  const sessionLink = `${appUrl}/jobs`;
  const tasks = job.tasks || [];
  const estimatedDuration = Math.ceil(tasks.length * 2.5) || 20;
  const ndCats = (testerProfile.nd_categories as string[]) || [];

  try {
    await sendJobOffer({
      chatId: testerProfile.telegram_chat_id,
      testerName: user.user_metadata?.full_name || "there",
      jobTitle: job.title,
      organizationName: job.organizations?.name || "a client",
      estimatedDuration,
      payAmount: job.pay_per_session / 100,
      sessionLink,
      ndCategory: ndCats[0] || undefined,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to send Telegram message. Please try again." },
      { status: 500 }
    );
  }
}
