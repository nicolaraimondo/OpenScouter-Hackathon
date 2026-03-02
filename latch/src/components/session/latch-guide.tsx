"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, User } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface LatchGuideProps {
  sessionId: string;
}

export function LatchGuide({ sessionId }: LatchGuideProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm the Latch Guide, your AI companion for this testing session. I'll help you through each task and flag any accessibility issues I notice. Ready to begin?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          sessionId,
        }),
      });

      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.content },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I had trouble responding. Could you try again?",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col border-t border-border">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <div className="flex h-5 w-5 items-center justify-center bg-accent text-accent-foreground text-[10px] font-mono font-bold">
          AI
        </div>
        <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
          Latch Guide
        </h3>
      </div>

      {/* Messages */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-3 space-y-3"
        role="log"
        aria-live="polite"
        aria-atomic="false"
      >
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-2 ${
              msg.role === "user" ? "flex-row-reverse" : ""
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {msg.role === "assistant" ? (
                <div className="flex h-6 w-6 items-center justify-center bg-accent/20 text-accent">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              ) : (
                <div className="flex h-6 w-6 items-center justify-center bg-primary/20 text-primary">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
            <div
              className={`max-w-[85%] px-3 py-2 text-sm ${
                msg.role === "user"
                  ? "bg-primary/10 text-foreground"
                  : "bg-card text-foreground"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2">
            <div className="flex h-6 w-6 items-center justify-center bg-accent/20 text-accent">
              <Bot className="h-3.5 w-3.5" />
            </div>
            <div className="bg-card px-3 py-2 text-sm text-muted-foreground">
              <span className="animate-pulse">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 border-t border-border p-3">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
          placeholder="Ask the Latch Guide..."
          disabled={loading}
          className="flex-1"
          aria-label="Message to Latch Guide"
        />
        <Button
          size="icon"
          onClick={handleSend}
          disabled={!input.trim() || loading}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
