import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runAgent, AGENTS } from "@/lib/ai/agent-runner";
import type { AIMessage } from "@/lib/ai/provider";
import { LATCH_GUIDE_SYSTEM } from "@/lib/ai/prompts";

export async function POST(request: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { messages, sessionId } = body as {
    messages: AIMessage[];
    sessionId?: string;
  };

  if (!messages || !Array.isArray(messages)) {
    return NextResponse.json(
      { error: "Messages array required" },
      { status: 400 }
    );
  }

  // Token saving: only keep last 10 messages to avoid bloating context
  const recentMessages = messages.slice(-10);

  const fullMessages: AIMessage[] = [
    { role: "system", content: LATCH_GUIDE_SYSTEM },
    ...recentMessages,
  ];

  const response = await runAgent(AGENTS.chatGuide, fullMessages);

  // Store AI note if in a session
  if (sessionId && response.content) {
    await supabase.from("session_notes").insert({
      session_id: sessionId,
      author_type: "ai",
      content: response.content,
    });
  }

  return NextResponse.json({
    content: response.content,
    model: response.model,
    provider: "flock",
    usedFallback: response.usedFallback,
  });
}
