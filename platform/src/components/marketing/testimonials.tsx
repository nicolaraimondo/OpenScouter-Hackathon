"use client";

import { useInView } from "@/hooks/use-in-view";
import { Quote } from "lucide-react";

const testimonials = [
  {
    quote:
      "We had no idea our checkout flow was causing that much confusion until we saw the facial expression data. The frustration spikes were impossible to ignore.",
    name: "[Name]",
    role: "Head of Product, E-Commerce Company",
  },
  {
    quote:
      "The neurodivergent testing angle was what sold us. If it works for the most sensitive users, it works for everyone.",
    name: "[Name]",
    role: "CRO Manager, SaaS Platform",
  },
  {
    quote:
      "We went from 12 WCAG violations to 2 in a single sprint after our first OpenScouter report.",
    name: "[Name]",
    role: "Accessibility Lead, Financial Services",
  },
];

export function Testimonials() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section ref={ref} className="px-6 py-section md:px-12">
      <div className="max-w-content mx-auto">
        <h2 className="text-h2 md:text-h1 font-heading text-foreground text-center mb-12">
          What People Are Saying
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
