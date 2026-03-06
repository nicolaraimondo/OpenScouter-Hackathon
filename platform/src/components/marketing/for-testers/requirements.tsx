"use client";

import { useInView } from "@/hooks/use-in-view";
import { CheckCircle } from "lucide-react";

const essentials = [
  {
    text: "You identify as neurodivergent",
    note: "Self-identified is fine — no formal diagnosis required",
  },
  {
    text: "You are 18 or older",
  },
];

const setupItems = [
  {
    text: "Chrome browser",
    note: "Free to install, works on any laptop or desktop",
  },
  {
    text: "Telegram account",
    note: "Free app, takes 2 minutes to set up — we'll walk you through it",
  },
  {
    text: "Webcam",
    note: "Optional — only used for facial expression analysis, which you can skip entirely",
  },
];

export function TesterRequirements() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section ref={ref} className="px-6 py-section md:px-12">
      <div className="max-w-content mx-auto max-w-prose">
        <h2
          className={`text-h2 font-heading text-foreground mb-8 transition-all duration-700 ${
            isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          What You Need
        </h2>

        <div
          className={`bg-teal-light rounded-xl p-8 md:p-10 transition-all duration-700 ${
            isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
          style={{ transitionDelay: "150ms" }}
        >
          {/* Essentials */}
          <ul className="space-y-4 mb-8">
            {essentials.map((item) => (
              <li key={item.text} className="flex items-start gap-3">
                <CheckCircle className="h-6 w-6 text-teal shrink-0 mt-0.5" />
                <div>
                  <p className="text-base font-medium text-foreground">
                    {item.text}
                  </p>
                  {item.note && (
                    <p className="text-sm text-medium-grey mt-0.5">
                      {item.note}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Setup items */}
          <p className="text-sm font-medium text-medium-grey uppercase tracking-wider mb-4">
            We&apos;ll help you set up
          </p>
          <ul className="space-y-4">
            {setupItems.map((item) => (
              <li key={item.text} className="flex items-start gap-3">
                <CheckCircle className="h-6 w-6 text-teal/50 shrink-0 mt-0.5" />
                <div>
                  <p className="text-base text-foreground">{item.text}</p>
                  {item.note && (
                    <p className="text-sm text-medium-grey mt-0.5">
                      {item.note}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Reassurance */}
          <p className="mt-8 text-sm text-medium-grey italic">
            Most testers complete setup in under 5 minutes. If you get stuck,
            our Telegram bot will guide you through each step.
          </p>
        </div>
      </div>
    </section>
  );
}
