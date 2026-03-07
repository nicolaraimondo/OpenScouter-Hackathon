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
  const { chatId, userId } = await request.json();

  // Try cookie-based auth first, fall back to userId from body
  let authenticatedUserId = userId;
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) authenticatedUserId = user.id;
  } catch {
    // Cookie auth failed — use userId from body
  }

  if (!authenticatedUserId || typeof authenticatedUserId !== "string") {
    return NextResponse.json({ error: "Missing user ID" }, { status: 400 });
  }

  if (!chatId || typeof chatId !== "string" || !/^\d+$/.test(chatId.trim())) {
    return NextResponse.json({ error: "Invalid Telegram ID" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Upsert: create tester_profiles row if it doesn't exist, or update telegram_chat_id
  const { error } = await admin
    .from("tester_profiles")
    .upsert(
      { user_id: authenticatedUserId, telegram_chat_id: chatId.trim() },
      { onConflict: "user_id", ignoreDuplicates: false }
    );

  if (error) {
    console.error("[telegram/connect] DB error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ connected: true });
}
