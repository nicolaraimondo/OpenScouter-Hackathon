/**
 * OpenScouter — Swappable AI Provider Abstraction
 *
 * FLock API (hackathon primary — open-source models: Qwen, DeepSeek, Kimi)
 * Anthropic Claude (production fallback — analysis + reports)
 * OpenAI GPT-4o (production fallback — live chat)
 *
 * All providers implement the same interface so they can be swapped at runtime.
 *
 * Priority chain:
 *   1. FLOCK_API_KEY set → FLock (hackathon)
 *   2. Neither           → Anthropic / OpenAI (production)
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
// OpenAI-compatible Provider (FLock, OpenAI, and any compatible API)
// ---------------------------------------------------------------------------

class OpenAICompatibleProvider implements AIProvider {
  constructor(
    public name: string,
    private baseUrl: string,
    private apiKey: string,
    private defaultModel: string
  ) {}

  async chat(messages: AIMessage[], options?: ChatOptions): Promise<AIResponse> {
    const model = options?.model ?? this.defaultModel;

    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.max_tokens ?? 2048,
      }),
    });

    if (!response.ok) {
      throw new Error(`${this.name} API error: ${response.status} ${response.statusText}`);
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
// Anthropic Provider (production — Claude, different API shape)
// ---------------------------------------------------------------------------

class AnthropicProvider implements AIProvider {
  name = "anthropic";
  private apiKey: string;
  private defaultModel: string;

  constructor(
    apiKey = process.env.ANTHROPIC_API_KEY ?? "",
    defaultModel = "claude-sonnet-4-6"
  ) {
    this.apiKey = apiKey;
    this.defaultModel = defaultModel;
  }

  async chat(messages: AIMessage[], options?: ChatOptions): Promise<AIResponse> {
    const model = options?.model ?? this.defaultModel;

    const systemMsg = messages.find((m) => m.role === "system");
    const conversationMsgs = messages.filter((m) => m.role !== "system");

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: options?.max_tokens ?? 2048,
        system: systemMsg?.content,
        messages: conversationMsgs.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return {
      content: data.content[0].text,
      model,
      usage: {
        prompt_tokens: data.usage.input_tokens,
        completion_tokens: data.usage.output_tokens,
      },
    };
  }
}

// ---------------------------------------------------------------------------
// Provider Registry — lazy singletons, get the right provider by task
// ---------------------------------------------------------------------------

type ProviderType = "flock" | "anthropic" | "openai";

const singletons: Partial<Record<ProviderType, AIProvider>> = {};

function getOrCreate(type: ProviderType, factory: () => AIProvider): AIProvider {
  return (singletons[type] ??= factory());
}

const providers: Record<ProviderType, () => AIProvider> = {
  // --- FLock API (hackathon primary) ---
  flock: () =>
    getOrCreate("flock", () =>
      new OpenAICompatibleProvider(
        "flock",
        process.env.FLOCK_API_URL ?? "https://rag-chat-ml-backend-prod.flock.io",
        process.env.FLOCK_API_KEY ?? "",
        "kimi-k2.5"                                  // model ID on FLock API
      )
    ),

  // --- Production ---
  anthropic: () => getOrCreate("anthropic", () => new AnthropicProvider()),
  openai: () =>
    getOrCreate("openai", () =>
      new OpenAICompatibleProvider(
        "openai",
        "https://api.openai.com",
        process.env.OPENAI_API_KEY ?? "",
        "gpt-4o"
      )
    ),
};

/**
 * Get an AI provider by name, or the default for the current environment.
 *
 * Priority: FLock (hackathon) → Anthropic (production)
 */
export function getProvider(name?: ProviderType): AIProvider {
  if (name) return providers[name]();
  if (process.env.FLOCK_API_KEY) return providers.flock();
  return providers.anthropic();
}

/**
 * Provider for live chat (Latch Guide).
 * FLock (hackathon) or OpenAI GPT-4o (production).
 */
export function getChatProvider(): AIProvider {
  if (process.env.FLOCK_API_KEY) return providers.flock();
  return providers.openai();
}

/**
 * Provider for session analysis (post-session AI notes).
 * FLock (hackathon) or Anthropic Claude (production).
 */
export function getAnalysisProvider(): AIProvider {
  if (process.env.FLOCK_API_KEY) return providers.flock();
  return providers.anthropic();
}
