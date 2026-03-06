"use client";

import { useState, useId } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navigation } from "@/components/marketing/navigation";
import { Footer } from "@/components/marketing/footer";
import {
  ArrowRight,
  Check,
  X,
  Minus,
  ChevronDown,
  Info,
} from "lucide-react";

// ─── DATA ─────────────────────────────────────────────────────

const COMPETITORS = [
  {
    name: "Fable",
    tagline:
      "Enterprise accessibility platform for broad disability testing",
    weaknesses: [
      "Targets broad disability (physical, visual, auditory) rather than neurodivergent-specific conditions like ADHD, dyslexia, and autism",
      "Average annual cost around $38,000 with enterprise contracts — prohibitive for startups and SMEs",
      "No free Chrome extension or consumer-facing product to acquire testers organically",
      "Manual recruitment and scheduling through their managed community — no self-serve marketplace",
      "No real-time behavioural data collection; relies on scheduled sessions and video recordings only",
      "Primarily serves Fortune 500 companies — not built for lean product teams needing fast iteration",
    ],
  },
  {
    name: "UserTesting",
    tagline:
      "General-purpose UX research platform with a massive tester panel",
    weaknesses: [
      "Zero accessibility or neurodivergent specialisation — it's a general UX panel with demographic filtering only",
      "Pricing starts around $25,000–$50,000/year for even small team plans with limited session credits",
      "Tester quality is frequently criticised in reviews — participants vary widely and lack specialist expertise",
      "No assistive technology profiling, neurodivergent screening, or cognitive accessibility insights",
      "Enterprise sales cycle with opaque pricing — you must speak to sales before seeing any numbers",
      "No companion tool for users — purely a B2B research platform with no consumer value proposition",
    ],
  },
  {
    name: "Maze",
    tagline:
      "Continuous product discovery with prototype testing and surveys",
    weaknesses: [
      "Designed for general prototype testing and surveys — has no accessibility testing capabilities whatsoever",
      "Panel of 5M+ participants has no neurodivergent or disability filtering options",
      "Paid plans start at $75–99/month but quickly escalate — AI features were removed from lower tiers",
      "Prototype crashes and reliability issues frequently mentioned in user reviews",
      "Quantitative-heavy approach (click paths, task completion) misses the qualitative nuance of cognitive accessibility",
      "No real-world behavioural data — testing is limited to prototype environments, not live products",
    ],
  },
  {
    name: "AbilityNet",
    tagline:
      "UK charity offering consultancy-based accessibility audits and training",
    weaknesses: [
      "Traditional consultancy model — projects start at £4,950+ with multi-week lead times for even basic reviews",
      "No self-serve platform or marketplace; everything requires scoping calls, NDAs, and manual coordination",
      "Not a technology product — it's a services firm, so there's no scalable on-demand testing capability",
      "Network of 350 disabled testers is managed, not a marketplace — you can't browse or select testers yourself",
      "Primarily WCAG audit-focused rather than real-user neurodivergent interaction testing",
      "Excellent reputation but fundamentally unscalable — each engagement is bespoke and expensive",
    ],
  },
  {
    name: "Loopanel",
    tagline:
      "AI-powered qualitative research analysis and repository tool",
    weaknesses: [
      "Not a testing platform at all — it's a research analysis and repository tool for processing existing recordings",
      "No tester panel, no participant recruitment, and no accessibility specialisation of any kind",
      "Priced at $395/month for teams — purely for analysis, not for conducting or sourcing user tests",
      "Doesn't address accessibility, neurodivergence, or WCAG compliance in any capacity",
      "Useful only post-research — it cannot help you find, screen, or manage neurodivergent testers",
      "Complementary tool at best; cannot replace an actual testing marketplace or accessibility platform",
    ],
  },
];

type Score = "full" | "partial" | "none";

interface FeatureData {
  tooltip: string;
  scores: Record<string, Score>;
}

const FEATURES: Record<string, FeatureData> = {
  "Neurodivergent Focus": {
    tooltip:
      "Whether the platform specifically caters to neurodivergent conditions like ADHD, dyslexia, and autism — not just broad disability categories",
    scores: {
      OpenScouter: "full",
      Fable: "partial",
      UserTesting: "none",
      Maze: "none",
      AbilityNet: "partial",
      Loopanel: "none",
    },
  },
  "Self-Serve Marketplace": {
    tooltip:
      "A two-sided marketplace where companies can browse, select, and book neurodivergent testers on-demand without sales calls or consultancy scoping",
    scores: {
      OpenScouter: "full",
      Fable: "none",
      UserTesting: "partial",
      Maze: "partial",
      AbilityNet: "none",
      Loopanel: "none",
    },
  },
  "Free Consumer Tool": {
    tooltip:
      "A free product (like the Latch Chrome extension) that provides real value to neurodivergent users while also serving as an organic acquisition channel for testers",
    scores: {
      OpenScouter: "full",
      Fable: "none",
      UserTesting: "none",
      Maze: "none",
      AbilityNet: "none",
      Loopanel: "none",
    },
  },
  "Real-Time Behavioural Data": {
    tooltip:
      "Passive collection of real browsing behaviour and interaction patterns from the extension, providing authentic data beyond scheduled test sessions",
    scores: {
      OpenScouter: "full",
      Fable: "none",
      UserTesting: "none",
      Maze: "none",
      AbilityNet: "none",
      Loopanel: "none",
    },
  },
  "Smart Automated Insights": {
    tooltip:
      "Automated analysis that identifies accessibility barriers and generates actionable recommendations from test data",
    scores: {
      OpenScouter: "full",
      Fable: "partial",
      UserTesting: "partial",
      Maze: "full",
      AbilityNet: "none",
      Loopanel: "full",
    },
  },
  "WCAG 2.2 AA Compliance": {
    tooltip:
      "Built-in testing and reporting against the latest Web Content Accessibility Guidelines 2.2 at AA level",
    scores: {
      OpenScouter: "full",
      Fable: "full",
      UserTesting: "none",
      Maze: "none",
      AbilityNet: "full",
      Loopanel: "none",
    },
  },
  "Startup-Friendly Pricing": {
    tooltip:
      "Transparent, affordable pricing accessible to early-stage startups and SMEs — not gated behind enterprise sales cycles or $25K+ annual contracts",
    scores: {
      OpenScouter: "full",
      Fable: "none",
      UserTesting: "none",
      Maze: "partial",
      AbilityNet: "none",
      Loopanel: "partial",
    },
  },
  "Neurodivergent Tester Profiles": {
    tooltip:
      "Detailed tester profiles including specific neurodivergent conditions, assistive tool usage, sensory preferences, and cognitive accessibility needs",
    scores: {
      OpenScouter: "full",
      Fable: "partial",
      UserTesting: "none",
      Maze: "none",
      AbilityNet: "partial",
      Loopanel: "none",
    },
  },
  "Personalisation Engine": {
    tooltip:
      "Adaptive UI that adjusts to each user's neurodivergent profile — including Calm Mode for sensory reduction, font adjustments, and colour modifications",
    scores: {
      OpenScouter: "full",
      Fable: "none",
      UserTesting: "none",
      Maze: "none",
      AbilityNet: "none",
      Loopanel: "none",
    },
  },
  "Prototype & Live Testing": {
    tooltip:
      "Ability to test both design prototypes and live production websites, capturing real-world interaction data",
    scores: {
      OpenScouter: "full",
      Fable: "partial",
      UserTesting: "full",
      Maze: "partial",
      AbilityNet: "partial",
      Loopanel: "none",
    },
  },
  "B2B Portal & Reporting": {
    tooltip:
      "Dedicated business portal with analytics dashboards, exportable reports, team collaboration tools",
    scores: {
      OpenScouter: "full",
      Fable: "full",
      UserTesting: "full",
      Maze: "full",
      AbilityNet: "partial",
      Loopanel: "full",
    },
  },
  "Video Session Recordings": {
    tooltip:
      "Recorded user testing sessions with timestamped annotations, allowing teams to replay and analyse tester interactions",
    scores: {
      OpenScouter: "full",
      Fable: "full",
      UserTesting: "full",
      Maze: "partial",
      AbilityNet: "partial",
      Loopanel: "full",
    },
  },
};

const CATEGORIES: Record<string, string[]> = {
  "Core Specialisation": [
    "Neurodivergent Focus",
    "Neurodivergent Tester Profiles",
    "WCAG 2.2 AA Compliance",
  ],
  "Platform & Marketplace": [
    "Self-Serve Marketplace",
    "Free Consumer Tool",
    "Startup-Friendly Pricing",
  ],
  "Data & Intelligence": [
    "Real-Time Behavioural Data",
    "Smart Automated Insights",
    "Personalisation Engine",
  ],
  "Testing Capabilities": [
    "Prototype & Live Testing",
    "B2B Portal & Reporting",
    "Video Session Recordings",
  ],
};

const ALL_NAMES = [
  "OpenScouter",
  "Fable",
  "UserTesting",
  "Maze",
  "AbilityNet",
  "Loopanel",
];

function countScores(name: string) {
  let full = 0;
  let partial = 0;
  Object.values(FEATURES).forEach((f) => {
    if (f.scores[name] === "full") full++;
    if (f.scores[name] === "partial") partial++;
  });
  return { full, partial, total: Object.keys(FEATURES).length };
}

// ─── SUB-COMPONENTS ───────────────────────────────────────────

function ScoreIcon({ score }: { score: Score }) {
  if (score === "full")
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-teal text-white">
        <Check className="h-4 w-4" />
      </span>
    );
  if (score === "partial")
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-yellow-500 text-white">
        <Minus className="h-4 w-4" />
      </span>
    );
  return (
    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-coral text-white">
      <X className="h-4 w-4" />
    </span>
  );
}

function FeatureTooltip({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className="relative inline-flex items-center ml-1.5 cursor-help"
      tabIndex={0}
      role="button"
      aria-label="More information"
      aria-describedby={show ? tooltipId : undefined}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
      onTouchStart={() => setShow(!show)}
    >
      <Info className="h-3.5 w-3.5 text-medium-grey/50 hover:text-teal transition-colors" aria-hidden="true" />
      {show && (
        <span id={tooltipId} role="tooltip" className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 bg-deep-navy text-white/80 px-3 py-2.5 rounded-lg text-xs leading-relaxed w-60 z-50 shadow-lg pointer-events-none border border-white/10">
          {text}
          <span className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-deep-navy" />
        </span>
      )}
    </span>
  );
}

// ─── PAGE ─────────────────────────────────────────────────────

export default function ComparePage() {
  const [expandedComp, setExpandedComp] = useState<number | null>(null);

  return (
    <main id="main-content" className="min-h-screen bg-background">
      <Navigation />

      {/* HERO */}
      <section className="relative bg-deep-navy overflow-hidden pt-32 pb-20 md:pt-40 md:pb-24 px-6 md:px-12">
        {/* Gradient orbs */}
        <div
          className="absolute -top-24 -right-24 w-[400px] h-[400px] rounded-full opacity-30 pointer-events-none"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle, rgba(0,212,170,0.2) 0%, transparent 60%)",
          }}
        />
        <div
          className="absolute -bottom-20 -left-16 w-[300px] h-[300px] rounded-full opacity-20 pointer-events-none"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle, rgba(255,107,107,0.15) 0%, transparent 60%)",
          }}
        />

        <div className="relative z-10 max-w-content mx-auto text-center">
          <Badge
            variant="outline"
            className="text-teal border-teal/30 text-xs mb-6"
          >
            HONEST COMPARISON
          </Badge>
          <h1 className="text-h1 md:text-hero font-heading text-white max-w-3xl mx-auto">
            You&apos;ve tried the alternatives.{" "}
            <span className="text-teal">Here&apos;s how they compare.</span>
          </h1>
          <p className="mt-6 text-body-lg text-white/60 max-w-xl mx-auto">
            Automated scanners catch 30–50% of issues. General user panels
            don&apos;t test for cognitive accessibility. Consultancies charge
            £15K+ for a PDF. Here&apos;s what testing with real neurodivergent
            users looks like instead.
          </p>
          <div className="mt-8">
            <a href="#comparison">
              <Button
                size="lg"
                className="bg-teal hover:bg-teal/90 text-white gap-2 text-base px-8 py-3"
              >
                View Full Comparison
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* SCORE SUMMARY CARDS */}
      <section className="relative z-10 -mt-10 px-6 md:px-12 mb-12">
        <div className="max-w-content mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {ALL_NAMES.map((name) => {
            const s = countScores(name);
            const isUs = name === "OpenScouter";
            return (
              <div
                key={name}
                className={`rounded-xl p-4 text-center ${
                  isUs
                    ? "bg-teal text-white shadow-lg shadow-teal/20"
                    : "bg-white border border-light-grey shadow-sm"
                }`}
              >
                {isUs && (
                  <span className="text-[10px] font-semibold text-white/70 uppercase tracking-wider block mb-1">
                    Us
                  </span>
                )}
                <p
                  className={`text-xs font-semibold mb-1 ${
                    isUs ? "text-white/80" : "text-medium-grey"
                  }`}
                >
                  {name}
                </p>
                <p
                  className={`text-3xl font-heading font-bold ${
                    isUs ? "text-white" : "text-foreground"
                  }`}
                >
                  {s.full}
                  <span
                    className={`text-sm font-normal ${
                      isUs ? "text-white/60" : "text-medium-grey/50"
                    }`}
                  >
                    /{s.total}
                  </span>
                </p>
                <p
                  className={`text-[10px] mt-1 ${
                    isUs ? "text-white/60" : "text-medium-grey/50"
                  }`}
                >
                  features matched
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* LEGEND */}
      <section id="comparison" className="px-6 md:px-12 mb-4">
        <div className="max-w-content mx-auto flex items-center justify-center gap-6 text-sm text-medium-grey">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal inline-block" />
            Full support
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 inline-block" />
            Partial / limited
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-coral inline-block" />
            Not supported
          </span>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section className="px-6 md:px-12 mb-16">
        <div className="max-w-content mx-auto overflow-x-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-light-grey overflow-hidden min-w-[700px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-light-grey">
                  <th scope="col" className="text-left py-4 px-5 text-[11px] font-semibold text-medium-grey uppercase tracking-widest min-w-[200px]">
                    Feature
                  </th>
                  {ALL_NAMES.map((name) => (
                    <th
                      scope="col"
                      key={name}
                      className={`py-4 px-3 text-center text-sm font-bold ${
                        name === "OpenScouter"
                          ? "text-teal bg-teal/5"
                          : "text-foreground"
                      }`}
                    >
                      {name === "OpenScouter" && (
                        <span className="block text-[10px] text-teal/60 mb-0.5">
                          ★ US
                        </span>
                      )}
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(CATEGORIES).map(
                  ([catName, featureNames]) => (
                    <CategoryRows
                      key={catName}
                      catName={catName}
                      featureNames={featureNames}
                    />
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* COMPETITOR BREAKDOWNS */}
      <section className="px-6 md:px-12 py-section bg-off-white">
        <div className="max-w-content mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-h2 md:text-h1 font-heading text-foreground mb-3">
              Why teams switch to OpenScouter
            </h2>
            <p className="text-body text-medium-grey max-w-xl mx-auto">
              Each alternative has strengths. Here&apos;s where they fall short
              on neurodivergent accessibility testing.
            </p>
          </div>

          <div className="space-y-4">
            {COMPETITORS.map((comp, i) => {
              const isExpanded = expandedComp === i;
              const theirScores = countScores(comp.name);
              const ourScores = countScores("OpenScouter");
              return (
                <div
                  key={comp.name}
                  className="bg-white rounded-xl border border-light-grey shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                >
                  {/* Header — clickable */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedComp(isExpanded ? null : i)
                    }
                    className="w-full flex items-center justify-between gap-4 p-5 text-left"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-deep-navy text-white font-bold text-lg shrink-0">
                        {comp.name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-foreground">
                          OpenScouter vs {comp.name}
                        </p>
                        <p className="text-xs text-medium-grey truncate">
                          {comp.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-center">
                        <p className="text-[10px] text-medium-grey uppercase font-semibold">
                          Them
                        </p>
                        <p className="text-xl font-bold text-medium-grey">
                          {theirScores.full}
                        </p>
                      </div>
                      <span className="text-xs text-medium-grey/40 font-semibold">
                        vs
                      </span>
                      <div className="text-center">
                        <p className="text-[10px] text-medium-grey uppercase font-semibold">
                          Us
                        </p>
                        <p className="text-xl font-bold text-teal">
                          {ourScores.full}
                        </p>
                      </div>
                      <ChevronDown
                        className={`h-5 w-5 text-medium-grey transition-transform duration-200 ml-2 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {/* Expanded weaknesses */}
                  {isExpanded && (
                    <div className="px-5 pb-5 border-t border-light-grey">
                      <p className="pt-4 pb-2 text-[11px] font-bold text-teal uppercase tracking-wider">
                        Why OpenScouter wins
                      </p>
                      <div className="space-y-2.5">
                        {comp.weaknesses.map((w, j) => (
                          <div
                            key={j}
                            className="flex gap-3 items-start p-3 rounded-lg bg-off-white border border-light-grey"
                          >
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal text-white text-[11px] font-bold shrink-0 mt-0.5">
                              {j + 1}
                            </span>
                            <p className="text-sm text-foreground/80 leading-relaxed">
                              {w}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-deep-navy px-6 md:px-12 py-section">
        <div className="max-w-content mx-auto text-center">
          <h2 className="text-h2 md:text-h1 font-heading text-white mb-4">
            Ready to test with real neurodivergent users?
          </h2>
          <p className="text-body text-white/60 max-w-lg mx-auto mb-8">
            Your first report in 48 hours. No enterprise sales cycle, no
            six-figure contract.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/register">
              <Button
                size="lg"
                className="bg-teal hover:bg-teal/90 text-white gap-2 text-base px-8 py-3"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/demo">
              <Button
                variant="outline"
                size="lg"
                className="border-white/30 text-white hover:bg-white/10 text-base px-8 py-3"
              >
                See how it works
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

// ─── TABLE ROWS ───────────────────────────────────────────────

function CategoryRows({
  catName,
  featureNames,
}: {
  catName: string;
  featureNames: string[];
}) {
  return (
    <>
      {/* Category header row */}
      <tr>
        <th
          scope="colgroup"
          colSpan={7}
          className="py-3 px-5 text-[11px] font-bold text-teal uppercase tracking-widest bg-off-white border-t border-light-grey text-left"
        >
          {catName}
        </th>
      </tr>
      {/* Feature rows */}
      {featureNames.map((fname) => (
        <tr key={fname} className="border-b border-light-grey/50">
          <th scope="row" className="py-3 px-5 text-sm font-medium text-foreground whitespace-nowrap">
            <span className="flex items-center">
              {fname}
              <FeatureTooltip text={FEATURES[fname].tooltip} />
            </span>
          </th>
          {ALL_NAMES.map((name) => (
            <td
              key={name}
              className={`py-3 px-3 text-center ${
                name === "OpenScouter" ? "bg-teal/5" : ""
              }`}
            >
              <ScoreIcon score={FEATURES[fname].scores[name]} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
