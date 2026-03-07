export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/telegram/connect
 *
 * Saves the user's Telegram chat ID to their tester profile.
 * Called from the onboarding page after the user gets their ID from the bot.
 */
export async function POST(request: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { chatId } = await request.json();
  if (!chatId || typeof chatId !== "string" || !/^\d+$/.test(chatId.trim())) {
    return NextResponse.json({ error: "Invalid Telegram ID" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("tester_profiles")
    .update({ telegram_chat_id: chatId.trim() })
    .eq("user_id", user.id);

  if (error) {
    console.error("[telegram/connect] DB error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ connected: true });
}
