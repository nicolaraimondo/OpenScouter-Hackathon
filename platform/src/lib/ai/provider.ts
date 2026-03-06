/**
 * OpenScouter — AI Provider (FLock-only)
 *
 * All AI goes through FLock API (OpenAI-compatible endpoint at api.flock.io).
 * Auth: x-litellm-api-key header.
 * Default model: gemini-3-flash-preview
 *
 * For agent-specific model routing with fallback, use agent-runner.ts instead.
 */

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIResponse {
  content: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
  };
}

export interface AIProvider {
  name: string;
  chat(messages: AIMessage[], options?: ChatOptions): Promise<AIResponse>;
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  max_tokens?: number;
}

// ---------------------------------------------------------------------------
// FLock Provider (OpenAI-compatible, x-litellm-api-key auth)
// ---------------------------------------------------------------------------

class FlockProvider implements AIProvider {
  name = "flock";
  private baseUrl: string;
  private apiKey: string;
  private defaultModel: string;

  constructor() {
    this.baseUrl = process.env.FLOCK_API_URL || "https://api.flock.io";
    this.apiKey = process.env.FLOCK_API_KEY || "";
    this.defaultModel = "gemini-3-flash-preview";
  }

  async chat(messages: AIMessage[], options?: ChatOptions): Promise<AIResponse> {
    const model = options?.model ?? this.defaultModel;

    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-litellm-api-key": this.apiKey,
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
      throw new Error(`FLock API error: ${response.status} ${response.statusText} ${text}`);
    }

    const data = await response.json();
    return {
      content: data.choices[0].message.content,
      model,
      usage: data.usage,
    };
  }
}

// ---------------------------------------------------------------------------
// Singleton
// ---------------------------------------------------------------------------

let singleton: FlockProvider | null = null;

function getFlockProvider(): FlockProvider {
  if (!singleton) singleton = new FlockProvider();
  return singleton;
}

/**
 * Get the AI provider. Always returns FLock.
 */
export function getProvider(): AIProvider {
  return getFlockProvider();
}

/**
 * Provider for live chat (Agent 1: Latch Guide).
 */
export function getChatProvider(): AIProvider {
  return getFlockProvider();
}

/**
 * Provider for session analysis and reports (Agents 2-4).
 */
export function getAnalysisProvider(): AIProvider {
  return getFlockProvider();
}
