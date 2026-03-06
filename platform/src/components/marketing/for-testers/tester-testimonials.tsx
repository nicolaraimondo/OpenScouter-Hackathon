"use client";

import { useInView } from "@/hooks/use-in-view";
import { Quote } from "lucide-react";

const testimonials = [
  {
    quote:
      "I was nervous about the webcam at first, but your face genuinely doesn't appear anywhere in the report. I just test websites like I normally would.",
    name: "[Name]",
    role: "Tester, ADHD",
  },
  {
    quote:
      "I get a Telegram message, I click accept, I test for 25 minutes, and the money arrives the same week. It's the most respectful gig work I've done.",
    name: "[Name]",
    role: "Tester, Dyslexia",
  },
  {
    quote:
      "For the first time, my brain working differently is treated as an asset, not a problem to fix.",
    name: "[Name]",
    role: "Tester, Autism",
  },
];

export function TesterTestimonials() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section ref={ref} className="px-6 py-section md:px-12">
      <div className="max-w-content mx-auto">
        <h2 className="text-h2 font-heading text-foreground text-center mb-12">
          What Testers Say
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div
              key={i}
              className={`bg-white rounded-lg border-l-[3px] border-teal p-6 shadow-sm transition-all duration-700 ${
                isInView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${i * 150}ms` }}
            >
              <Quote
                className="h-8 w-8 text-teal/30 mb-3"
                aria-hidden="true"
              />
              <blockquote className="text-sm text-foreground leading-relaxed mb-4">
                &ldquo;{t.quote}&rdquo;
              </blockquote>
              <p className="text-sm font-semibold text-foreground">{t.name}</p>
              <p className="text-xs text-medium-grey">{t.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
