"use client";

import { useInView } from "@/hooks/use-in-view";
import { ScanLine, Zap, Globe } from "lucide-react";

const evidenceCards = [
  {
    title: "Heightened Pattern Recognition",
    icon: ScanLine,
    body: "Research published in Psychology Today documents that autistic individuals process more information at rest and demonstrate measurable strengths in attention, memory, and pattern detection. They notice inconsistencies and friction points that neurotypical users subconsciously work around.",
    source: "Psychology Today, Feb 2025",
  },
  {
    title: "Sensitivity as Strength",
    icon: Zap,
    body: "Like canaries whose intense air metabolism made them sensitive to danger, neurodivergent individuals\u2019 intense cognitive processing makes them sensitive to poor UX. What causes mild friction for a typical user causes a total breakdown for a neurodivergent tester \u2014 revealing problems before they reach your mainstream audience.",
    source: "British Psychological Society, Jan 2025",
  },
  {
    title: "The Curb-Cut Effect in Digital",
    icon: Globe,
    body: "Just as wheelchair ramps benefit parents with pushchairs and delivery workers, fixing UX issues flagged by neurodivergent testers improves the experience for ALL users. Research consistently shows that designs optimised for cognitive accessibility outperform on conversion, engagement, and satisfaction metrics across the board.",
    source: "W3C Cognitive Accessibility Guidelines",
  },
];

function FrictionPyramid() {
  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-sm font-medium text-medium-grey uppercase tracking-wider">
        The Friction Detection Pyramid
      </p>

      <div className="relative w-full max-w-sm mx-auto">
        {/* Pyramid tiers */}
        <div className="flex flex-col items-center gap-3">
          {/* Top tier — ND users */}
          <div className="w-[45%] py-4 px-3 rounded-lg bg-teal/10 border border-teal/30 text-center">
            <p className="text-sm font-semibold text-teal">
              Neurodivergent Users
            </p>
            <p className="text-xs text-teal/70 mt-0.5">
              Detect friction first
            </p>
          </div>

          {/* Arrow */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            className="text-medium-grey/40"
            aria-hidden="true"
          >
            <path
              d="M10 0 L10 14 M5 10 L10 16 L15 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>

          {/* Middle tier — Power users */}
          <div className="w-[65%] py-4 px-3 rounded-lg bg-coral/10 border border-coral/30 text-center">
            <p className="text-sm font-semibold text-coral">Power Users</p>
            <p className="text-xs text-coral/70 mt-0.5">
              Notice issues eventually
            </p>
          </div>

          {/* Arrow */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            className="text-medium-grey/40"
            aria-hidden="true"
          >
            <path
              d="M10 0 L10 14 M5 10 L10 16 L15 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>

          {/* Bottom tier — Mainstream */}
          <div className="w-[85%] py-4 px-3 rounded-lg bg-medium-grey/10 border border-medium-grey/30 text-center">
            <p className="text-sm font-semibold text-medium-grey">
              Mainstream Users
            </p>
            <p className="text-xs text-medium-grey/60 mt-0.5">
              Bounce silently
            </p>
          </div>
        </div>
      </div>

      {/* Callout box */}
      <div className="mt-6 p-5 border-l-4 border-coral bg-coral/5 rounded-r-lg max-w-sm">
        <p className="text-sm text-foreground leading-relaxed">
          <strong>The bottom line:</strong> If a neurodivergent tester can
          complete your checkout flow without friction, your mainstream users
          will breeze through it.
        </p>
      </div>
    </div>
  );
}

export function CanaryResearch() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section
      id="canary-research"
      ref={ref}
      className="px-6 py-section md:px-12 bg-off-white"
    >
      <div className="max-w-content mx-auto">
        {/* Heading */}
        <div className="text-center max-w-prose mx-auto mb-16">
          <h2 className="text-h2 md:text-h1 font-heading text-foreground">
            Why Neurodivergent Testers Find What Others Miss
          </h2>
          <p className="mt-4 text-body text-medium-grey">
            Research shows that neurodivergent individuals experience usability
            friction earlier and more intensely — making them the most effective
            early-warning system for bad UX.
          </p>
        </div>

        {/* Two column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          {/* Left — Evidence cards */}
          <div className="space-y-6">
            <p className="text-sm font-semibold text-medium-grey uppercase tracking-wider mb-4">
              The Science
            </p>
            {evidenceCards.map((card, i) => (
              <div
                key={card.title}
                className={`p-6 bg-white rounded-lg border-l-[3px] border-teal shadow-sm transition-all duration-700 ${
                  isInView
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
                style={{ transitionDelay: `${i * 200}ms` }}
              >
                <div className="flex items-start gap-3 mb-3">
                  <card.icon className="h-5 w-5 text-teal shrink-0 mt-0.5" />
                  <h3 className="text-lg font-semibold text-foreground font-heading">
                    {card.title}
                  </h3>
                </div>
                <p className="text-sm text-medium-grey leading-relaxed">
                  {card.body}
                </p>
                <p className="mt-3 text-xs text-medium-grey/60 italic">
                  {card.source}
                </p>
              </div>
            ))}
          </div>

          {/* Right — Pyramid */}
          <div
            className={`flex items-center transition-all duration-700 delay-300 ${
              isInView
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <FrictionPyramid />
          </div>
        </div>
      </div>
    </section>
  );
}
