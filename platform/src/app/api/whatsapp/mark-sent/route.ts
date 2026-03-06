import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/whatsapp/mark-sent
 *
 * Marks a WhatsApp job queue item as "sent" after the OpenClaw agent
 * has delivered the WhatsApp message to the tester.
 *
 * Auth: Bearer token (OPENCLAW_API_TOKEN)
 * Body: { queue_id: string }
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

    const { error } = await supabase
      .from("whatsapp_job_queue")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", queue_id)
      .eq("status", "pending");

    if (error) {
      console.error("[whatsapp/mark-sent] update failed:", error);
      return NextResponse.json({ error: "Failed to update" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[whatsapp/mark-sent] unexpected error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
