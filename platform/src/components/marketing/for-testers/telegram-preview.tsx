"use client";

import { useInView } from "@/hooks/use-in-view";
import { MessageCircle } from "lucide-react";

const messages = [
  {
    sender: "bot",
    text: "New test available: E-commerce checkout flow. £25. Estimated time: 25 min. Accept?",
  },
  {
    sender: "user",
    text: "Accept",
  },
  {
    sender: "bot",
    text: "Great! Here's your test link. You have 48 hours. Good luck!",
  },
];

export function TesterTelegramPreview() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section ref={ref} className="px-6 py-section md:px-12 bg-off-white">
      <div className="max-w-content mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Text content */}
          <div
            className={`transition-all duration-700 ${
              isInView
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <MessageCircle className="h-10 w-10 text-[#2AABEE] mb-4" />
            <h2 className="text-h2 font-heading text-foreground mb-4">
              Everything Happens Through Telegram
            </h2>
            <p className="text-medium-grey mb-2">
              Job offers, test links, and payment confirmations — all delivered
              straight to your Telegram. No email clutter, no extra app to
              download.
            </p>
            <p className="text-sm text-medium-grey">
              You&apos;ll connect your Telegram account during onboarding.
            </p>
            <p className="mt-4 text-sm text-medium-grey italic">
              No spam. Average 2-3 job offers per week based on your profile.
            </p>
          </div>

          {/* Chat mockup */}
          <div
            className={`transition-all duration-700 ${
              isInView
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
            style={{ transitionDelay: "200ms" }}
          >
            <div className="rounded-xl border border-light-grey bg-white shadow-sm overflow-hidden max-w-sm mx-auto">
              {/* Chat header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-[#2AABEE] text-white">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">OpenScouter Bot</p>
                  <p className="text-[10px] text-white/70">online</p>
                </div>
              </div>

              {/* Messages */}
              <div className="p-4 space-y-3 bg-[#F0F0F0]">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${
                      msg.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] px-3 py-2 rounded-lg text-sm leading-relaxed ${
                        msg.sender === "user"
                          ? "bg-[#DCF8C6] text-foreground rounded-br-none"
                          : "bg-white text-foreground rounded-bl-none shadow-sm"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
