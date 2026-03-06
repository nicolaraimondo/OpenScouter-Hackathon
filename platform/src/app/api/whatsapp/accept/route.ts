import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomBytes } from "crypto";

/**
 * POST /api/whatsapp/accept
 *
 * Handles a tester accepting a job via WhatsApp.
 * Creates a session token and returns the session link for the agent
 * to forward to the tester.
 *
 * Auth: Bearer token (OPENCLAW_API_TOKEN)
 * Body: { queue_id: string }
 * Response: { session_link: string }
 */
export async function POST(request: NextRequest) {
  // Validate Bearer token
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");

  if (!token || token !== process.env.OPENCLAW_API_TOKEN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { queue_id } = body;

  if (!queue_id) {
    return NextResponse.json({ error: "queue_id required" }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();

    // Look up queue item
    const { data: queueItem, error: lookupError } = await supabase
      .from("whatsapp_job_queue")
      .select("id, session_id, status")
      .eq("id", queue_id)
      .single();

    if (lookupError || !queueItem) {
      return NextResponse.json({ error: "Queue item not found" }, { status: 404 });
    }

    if (queueItem.status !== "sent") {
      return NextResponse.json(
        { error: `Cannot accept: current status is '${queueItem.status}'` },
        { status: 400 }
      );
    }

    // Generate session token (24h expiry) — same pattern as Telegram accept flow
    const sessionToken = randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { error: tokenError } = await supabase
      .from("session_tokens")
      .insert({
        session_id: queueItem.session_id,
        token: sessionToken,
        expires_at: expiresAt,
      });

    if (tokenError) {
      console.error("[whatsapp/accept] token creation failed:", tokenError);
      return NextResponse.json({ error: "Failed to create session token" }, { status: 500 });
    }

    // Update queue status
    await supabase
      .from("whatsapp_job_queue")
      .update({
        status: "accepted",
        responded_at: new Date().toISOString(),
      })
      .eq("id", queue_id);

    // Build session link
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.openscouter.com";
    const sessionLink = `${baseUrl}/go/${queueItem.session_id}?token=${sessionToken}`;

    return NextResponse.json({
      success: true,
      session_link: sessionLink,
    });
  } catch (err) {
    console.error("[whatsapp/accept] unexpected error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
