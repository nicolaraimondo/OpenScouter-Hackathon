/**
 * OpenScouter — Agent Runner with Primary/Fallback Model Strategy
 *
 * Thin wrapper that tries the primary model (Gemini 3 Flash) via FLock,
 * then falls back to secondary (Kimi K2 Thinking) on failure.
 * Both use the same FLock API — no other providers needed.
 */

import type { AIMessage, AIResponse, ChatOptions } from "./provider";

// ---------------------------------------------------------------------------
// Agent Configuration
// ---------------------------------------------------------------------------

export interface AgentConfig {
  name: string;
  primaryModel: string;
  fallbackModel: string;
}

export const AGENTS = {
  chatGuide: {
    name: "chat-guide",
    primaryModel: "gemini-3-flash-preview",
    fallbackModel: "kimi-k2-thinking",
  },
  analyst: {
    name: "analyst",
    primaryModel: "gemini-3-flash-preview",
    fallbackModel: "kimi-k2-thinking",
  },
  reportWriter: {
    name: "report-writer",
    primaryModel: "gemini-3-flash-preview",
    fallbackModel: "kimi-k2-thinking",
  },
  synthesizer: {
    name: "synthesizer",
    primaryModel: "gemini-3-flash-preview",
    fallbackModel: "kimi-k2-thinking",
  },
} as const;

// ---------------------------------------------------------------------------
// FLock API Call
// ---------------------------------------------------------------------------

async function flockChat(
  messages: AIMessage[],
  model: string,
  options?: ChatOptions
): Promise<AIResponse> {
  const apiUrl = process.env.FLOCK_API_URL || "https://api.flock.io";
  const apiKey = process.env.FLOCK_API_KEY || "";

  const response = await fetch(`${apiUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-litellm-api-key": apiKey,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.max_tokens ?? 2048,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`FLock API error (${model}): ${response.status} ${response.statusText} ${text}`);
  }

  const data = await response.json();
  return {
    content: data.choices[0].message.content,
    model,
    usage: data.usage,
  };
}

// ---------------------------------------------------------------------------
// Agent Runner — primary with fallback
// ---------------------------------------------------------------------------

export async function runAgent(
  config: AgentConfig,
  messages: AIMessage[],
  options?: ChatOptions
): Promise<AIResponse & { usedFallback: boolean }> {
  try {
    const result = await flockChat(messages, config.primaryModel, options);
    return { ...result, usedFallback: false };
  } catch (primaryError) {
    console.warn(
      `Agent ${config.name}: primary model (${config.primaryModel}) failed, falling back to ${config.fallbackModel}`,
      primaryError
    );
    const result = await flockChat(messages, config.fallbackModel, options);
    return { ...result, usedFallback: true };
  }
}
