/**
 * Telegram Bot API wrapper for OpenScouter notifications.
 *
 * Handles:
 * - Sending job offers to testers
 * - Session completion notifications
 * - Payment confirmations
 *
 * Uses the Telegram Bot HTTP API directly (no npm dependency needed).
 */

const TELEGRAM_API = "https://api.telegram.org/bot";

function getBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN not set");
  return token;
}

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3002";
}

interface TelegramResponse {
  ok: boolean;
  result?: unknown;
  description?: string;
}

async function callApi(method: string, body: Record<string, unknown>): Promise<TelegramResponse> {
  const res = await fetch(`${TELEGRAM_API}${getBotToken()}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

/**
 * Send a job offer to a tester via Telegram.
 */
export async function sendJobOffer(options: {
  chatId: string;
  testerName: string;
  jobTitle: string;
  organizationName: string;
  estimatedDuration: number;
  payAmount: number;
  sessionLink: string;
  ndCategory?: string;
}): Promise<TelegramResponse> {
  const {
    chatId,
    testerName,
    jobTitle,
    organizationName,
    estimatedDuration,
    payAmount,
    sessionLink,
    ndCategory,
  } = options;

  const profileMatch = ndCategory ? ` matches your ${ndCategory} profile` : "";
  const text =
    `Hey ${testerName}! 👋\n\n` +
    `New test${profileMatch} —\n` +
    `*${jobTitle}* for ${organizationName}\n` +
    `⏱ ~${estimatedDuration} min | 💷 £${payAmount}\n\n` +
    `Interested?`;

  return callApi("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "✅ Yes, let's go", callback_data: `accept:${sessionLink}` },
          { text: "❌ Not now", callback_data: "decline" },
        ],
      ],
    },
  });
}

/**
 * Send session link after tester accepts.
 */
export async function sendSessionLink(options: {
  chatId: string;
  sessionLink: string;
  jobTitle: string;
}): Promise<TelegramResponse> {
  const text =
    `Great! Here's your test link:\n\n` +
    `🔗 [Start testing: ${options.jobTitle}](${options.sessionLink})\n\n` +
    `Make sure you have the Latch extension installed. ` +
    `When you click the link, you'll see a briefing card explaining each step.\n\n` +
    `Tips:\n` +
    `• Think aloud — say what you notice\n` +
    `• Tap "Flag" if something feels off\n` +
    `• Take breaks whenever you need`;

  return callApi("sendMessage", {
    chat_id: options.chatId,
    text,
    parse_mode: "Markdown",
    disable_web_page_preview: false,
  });
}

/**
 * Send completion notification.
 */
export async function sendCompletionNotice(options: {
  chatId: string;
  payAmount: number;
}): Promise<TelegramResponse> {
  const text =
    `Done, nice work! 🎉\n\n` +
    `💷 £${options.payAmount} is processing — usually arrives within 3 days.\n\n` +
    `Thanks for making the web more accessible!`;

  return callApi("sendMessage", {
    chat_id: options.chatId,
    text,
    parse_mode: "Markdown",
  });
}

/**
 * Send payment confirmation.
 */
export async function sendPaymentConfirmation(options: {
  chatId: string;
  amount: number;
}): Promise<TelegramResponse> {
  const text =
    `💰 Your £${options.amount} payment has been sent!\n\n` +
    `It should appear in your account shortly. ` +
    `Let us know if you have any questions.`;

  return callApi("sendMessage", {
    chat_id: options.chatId,
    text,
    parse_mode: "Markdown",
  });
}

/**
 * Answer a callback query (inline keyboard response).
 */
export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string
): Promise<TelegramResponse> {
  return callApi("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text: text || "Got it!",
  });
}

/**
 * Send a plain text message.
 */
export async function sendTextMessage(chatId: string, text: string): Promise<TelegramResponse> {
  return callApi("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
  });
}

/**
 * Set the webhook URL for receiving Telegram updates.
 */
export async function setWebhook(): Promise<TelegramResponse> {
  const appUrl = getAppUrl();
  return callApi("setWebhook", {
    url: `${appUrl}/api/telegram/webhook`,
    allowed_updates: ["message", "callback_query"],
  });
}
