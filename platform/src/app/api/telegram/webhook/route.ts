import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { answerCallbackQuery, sendSessionLink, sendTextMessage } from "@/lib/telegram/bot";

/**
 * POST /api/telegram/webhook
 *
 * Receives updates from Telegram when testers interact with bot messages.
 * Handles:
 * - Callback queries from inline keyboard (accept/decline job offers)
 * - Text messages (forwarded to FLock AI for conversational responses)
 */
export async function POST(request: NextRequest) {
  const update = await request.json();

  // Handle inline keyboard callbacks (Accept / Decline)
  if (update.callback_query) {
    const { id: callbackId, data, message } = update.callback_query;
    const chatId = message?.chat?.id?.toString();

    if (data?.startsWith("accept:")) {
      // Tester accepted — extract session ID from callback_data
      const sessionId = data.replace("accept:", "");

      await answerCallbackQuery(callbackId, "You're in! Sending the test link...");

      // Extract job title from the original message text
      const originalText = message?.text || "";
      const titleMatch = originalText.match(/\*(.+?)\*/);
      const jobTitle = titleMatch?.[1] || "Accessibility Test";

      if (chatId) {
        const supabaseAdmin = createAdminClient();

        // Look up session token and target URL
        const { data: tokenRow } = await supabaseAdmin
          .from("session_tokens")
          .select("token")
          .eq("session_id", sessionId)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        const { data: sessionRow } = await supabaseAdmin
          .from("sessions")
          .select("target_url")
          .eq("id", sessionId)
          .single();

        const token = tokenRow?.token || "";
        const targetUrl = sessionRow?.target_url || undefined;
        await sendSessionLink({ chatId, sessionId, token, jobTitle, targetUrl });
      }

      // Update notification status
      const supabase = createAdminClient();
      // Find the notification by matching the tester's telegram chat ID
      const { data: tester } = await supabase
        .from("tester_profiles")
        .select("id")
        .eq("telegram_chat_id", chatId)
        .single();

      if (tester) {
        await supabase
          .from("job_notifications")
          .update({ status: "accepted", responded_at: new Date().toISOString() })
          .eq("tester_id", tester.id)
          .eq("status", "sent");
      }
    } else if (data === "decline") {
      await answerCallbackQuery(callbackId, "No worries! We'll find you another one.");

      const supabase = createAdminClient();
      const { data: tester } = await supabase
        .from("tester_profiles")
        .select("id")
        .eq("telegram_chat_id", chatId)
        .single();

      if (tester) {
        await supabase
          .from("job_notifications")
          .update({ status: "declined", responded_at: new Date().toISOString() })
          .eq("tester_id", tester.id)
          .eq("status", "sent");
      }
    }

    return NextResponse.json({ ok: true });
  }

  // Handle text messages
  if (update.message?.text) {
    const chatId = update.message.chat.id.toString();
    const text = update.message.text;

    // Handle bare /start — reply with chat ID for manual connection
    if (text === "/start") {
      await sendTextMessage(
        chatId,
        `Welcome to OpenScouter! 👋\n\n` +
          `Your Telegram ID: \`${chatId}\`\n\n` +
          `Copy the number above and paste it on the OpenScouter onboarding page to connect your account.`
      );
      return NextResponse.json({ ok: true });
    }

    // Handle /start <userId> — links Telegram to OpenScouter account
    // Also handle when user copies command from fallback UI (may include extra whitespace)
    const startMatch = text.match(/^\/start\s+(.+)/);
    if (startMatch) {
      const userId = startMatch[1].trim();
      if (userId) {
        console.log(`[Telegram webhook] /start received: chatId=${chatId}, userId=${userId}`);
        const supabase = createAdminClient();

        // Try upsert first (works if tester_profiles row already exists)
        const { error: upsertError } = await supabase
          .from("tester_profiles")
          .upsert(
            { user_id: userId, telegram_chat_id: chatId },
            { onConflict: "user_id", ignoreDuplicates: false }
          );

        if (upsertError) {
          console.error("[Telegram webhook] upsert failed:", upsertError.message);

          // Fallback: try a direct update (row might exist but upsert had issues)
          const { error: updateError } = await supabase
            .from("tester_profiles")
            .update({ telegram_chat_id: chatId })
            .eq("user_id", userId);

          if (updateError) {
            console.error("[Telegram webhook] update fallback also failed:", updateError.message);
            await sendTextMessage(
              chatId,
              "Something went wrong linking your account. " +
                "Please go back to OpenScouter and try the connection again."
            );
            return NextResponse.json({ ok: true });
          }
        }

        console.log(`[Telegram webhook] Successfully linked chatId=${chatId} to userId=${userId}`);
        await sendTextMessage(
          chatId,
          `✅ *Connected!*\n\nYou'll receive job offers here.\n\n` +
            `If the onboarding page doesn't update, your Telegram ID is: \`${chatId}\`\n` +
            `Paste it on the onboarding page to connect manually.`
        );
      }
    }

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true });
}
