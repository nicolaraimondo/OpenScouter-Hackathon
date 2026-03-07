export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * GET /api/telegram/check-connection
 *
 * Checks whether the authenticated user has linked their Telegram account.
 * Uses admin client to bypass RLS — ensures reliable reads regardless
 * of client-side auth token state.
 */
export async function GET(request: Request) {
  // Try cookie auth first, fall back to userId query param
  let uid: string | null = null;

  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) uid = user.id;
  } catch {
    // Cookie auth failed
  }

  if (!uid) {
    const { searchParams } = new URL(request.url);
    uid = searchParams.get("userId");
  }

  if (!uid) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("tester_profiles")
    .select("telegram_chat_id")
    .eq("user_id", uid)
    .maybeSingle();

  if (error) {
    console.error("[check-connection] DB error:", error.message);
    return NextResponse.json({ connected: false });
  }

  return NextResponse.json({
    connected: !!data?.telegram_chat_id,
  });
}
