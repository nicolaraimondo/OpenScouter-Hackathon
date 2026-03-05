import { NextRequest, NextResponse } from "next/server";
import { setWebhook } from "@/lib/telegram/bot";

/**
 * GET /api/telegram/setup?secret=<TELEGRAM_BOT_TOKEN>
 *
 * One-time endpoint to register the webhook URL with Telegram.
 * Protected by requiring the bot token as a secret query param.
 * Call once after deployment:
 *   curl "https://openscouter.com/api/telegram/setup?secret=YOUR_BOT_TOKEN"
 */
export async function GET(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get("secret");
  const botToken = process.env.TELEGRAM_BOT_TOKEN;

  if (!secret || !botToken || secret !== botToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await setWebhook();
    return NextResponse.json({
      ok: result.ok,
      description: result.description || "Webhook registered",
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to set webhook", details: String(error) },
      { status: 500 }
    );
  }
}
