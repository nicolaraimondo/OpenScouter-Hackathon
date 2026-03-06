"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Shield, Award, CheckCircle } from "lucide-react";

function DashboardMockup() {
  return (
    <div
      className="relative w-full max-w-md mx-auto"
      role="img"
      aria-label="Dashboard mockup showing emotion analysis gauges, a behaviour heatmap, and a WCAG violation alert"
    >
      {/* Browser chrome */}
      <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm overflow-hidden shadow-2xl" aria-hidden="true">
        {/* Title bar */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border-b border-white/10">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-400/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-400/60" />
          </div>
          <div className="flex-1 mx-8">
            <div className="h-5 rounded bg-white/10 text-[10px] text-white/70 flex items-center justify-center">
              openscouter.com/session/live
            </div>
          </div>
        </div>

        {/* Dashboard content */}
        <div className="p-4 space-y-4">
          {/* Emotion gauges */}
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-white/70 uppercase tracking-wider">
              Emotion Analysis
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Frustration", value: 72, color: "bg-coral" },
                { label: "Confusion", value: 58, color: "bg-yellow-400" },
                { label: "Neutral", value: 35, color: "bg-medium-grey" },
                { label: "Joy", value: 12, color: "bg-teal" },
              ].map((emotion) => (
                <div key={emotion.label} className="text-center">
                  <div className="relative w-10 h-10 mx-auto mb-1">
                    <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90">
                      <circle
                        cx="18"
                        cy="18"
                        r="15"
                        fill="none"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="3"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="15"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeDasharray={`${emotion.value} ${100 - emotion.value}`}
                        className={
                          emotion.color === "bg-coral"
                            ? "text-coral"
                            : emotion.color === "bg-yellow-400"
                            ? "text-yellow-400"
                            : emotion.color === "bg-medium-grey"
                            ? "text-medium-grey"
                            : "text-teal"
                        }
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white">
                      {emotion.value}%
                    </span>
                  </div>
                  <p className="text-[8px] text-white/70">{emotion.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Heatmap area */}
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-white/70 uppercase tracking-wider">
              Behaviour Heatmap
            </p>
            <div className="relative h-24 rounded bg-white/5 border border-white/10 overflow-hidden">
              {/* Heatmap dots */}
              {[
                { x: 20, y: 30, size: 24, opacity: 0.6 },
                { x: 45, y: 50, size: 32, opacity: 0.8 },
                { x: 70, y: 25, size: 18, opacity: 0.4 },
                { x: 55, y: 70, size: 28, opacity: 0.7 },
                { x: 30, y: 60, size: 20, opacity: 0.5 },
                { x: 80, y: 55, size: 22, opacity: 0.5 },
              ].map((dot, i) => (
                <div
                  key={i}
                  className="absolute rounded-full"
                  style={{
                    left: `${dot.x}%`,
                    top: `${dot.y}%`,
                    width: dot.size,
                    height: dot.size,
                    background: `radial-gradient(circle, rgba(255, 107, 107, ${dot.opacity}) 0%, transparent 70%)`,
                    transform: "translate(-50%, -50%)",
                  }}
                />
              ))}
              {/* Grid lines */}
              <div className="absolute inset-0 grid grid-cols-4 grid-rows-3">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="border border-white/5" />
                ))}
              </div>
            </div>
          </div>

          {/* WCAG tag */}
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-coral/20 text-coral text-[9px] font-medium">
              Critical
            </span>
            <span className="text-[9px] text-white/70">
              WCAG 4.1.2 — Button missing accessible label
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const rotatingPhrases = [
  "your product through neurodivergent eyes?",
  "where your users actually get stuck?",
  "the frustration your analytics miss?",
  "the moment a user gives up?",
  "what 20% of your users really experience?",
  "the emotion behind every click?",
];

export function HeroSection() {
  const [currentPhrase, setCurrentPhrase] = useState(0);
  const [animationState, setAnimationState] = useState<"idle" | "sliding">(
    "idle"
  );
  const [paused, setPaused] = useState(false);

  const nextPhrase = (currentPhrase + 1) % rotatingPhrases.length;

  useEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (paused || reducedMotion) return;

    const interval = setInterval(() => {
      setAnimationState("sliding");
    }, 5000);
    return () => clearInterval(interval);
  }, [paused]);

  const handleAnimationEnd = () => {
    setCurrentPhrase((prev) => (prev + 1) % rotatingPhrases.length);
    setAnimationState("idle");
  };

  return (
    <section className="relative min-h-screen flex items-center bg-deep-navy overflow-hidden">
      {/* Gradient mesh background */}
      <div
        className="absolute top-0 right-0 w-[600px] h-[600px] animate-gradient-drift pointer-events-none"
        aria-hidden="true"
        data-decorative="true"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,212,170,0.15) 0%, transparent 60%), radial-gradient(ellipse at 60% 40%, rgba(255,107,107,0.1) 0%, transparent 50%)",
        }}
      />

      <div className="relative z-10 w-full max-w-content mx-auto px-6 md:px-12 pt-32 pb-20 md:pt-40 md:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16 items-center">
          {/* Left side — 60% */}
          <div className="lg:col-span-3">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 mb-6 rounded-full bg-teal/10 border border-teal/20 text-teal text-sm font-medium">
              <span className="rainbow-infinity text-base" aria-hidden="true">
                ∞
              </span>
              Accessibility testing with real neurodivergent users
            </div>

            {/* Headline with rotating text — vertical ticker */}
            <h1 className="text-h1 md:text-hero font-heading text-white max-w-2xl">
              What if you could see
            </h1>

            <button
              type="button"
              onClick={() => setPaused(!paused)}
              className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:px-3 focus:py-1 focus:bg-teal focus:text-white focus:rounded-md focus:text-sm"
              aria-label={paused ? "Resume rotating text" : "Pause rotating text"}
            >
              {paused ? "Resume" : "Pause"}
            </button>

            <div className="relative h-[12rem] md:h-[8.125rem] overflow-hidden max-w-2xl mt-1">
              <div
                className={`ticker-track ${
                  animationState === "sliding"
                    ? "animate-ticker-slide-up"
                    : ""
                }`}
                onAnimationEnd={handleAnimationEnd}
                aria-live="polite"
              >
                <div className="ticker-item text-h1 md:text-hero font-heading text-teal">
                  {rotatingPhrases[currentPhrase]}
                </div>
                <div
                  className="ticker-item text-h1 md:text-hero font-heading text-teal"
                  aria-hidden="true"
                >
                  {rotatingPhrases[nextPhrase]}
                </div>
              </div>
            </div>

            {/* Subheadline */}
            <p className="mt-6 text-body-lg text-white/70 max-w-prose">
              Neurodivergent testers surface the UX friction that drives users
              away and kills conversions. Smart analysis maps it to WCAG, ranks
              it by impact, and tells your team what to fix first.
            </p>

            {/* CTAs */}
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 h-12 bg-teal hover:bg-teal/90 text-white font-semibold text-base px-8 py-3 rounded-lg transition-colors"
              >
                See your first report
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex items-center justify-center h-12 border-2 border-white/30 text-white hover:bg-white/10 font-semibold text-base px-8 py-3 rounded-lg transition-colors"
              >
                See how it works
              </Link>
            </div>

            {/* Trust bar */}
            <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 text-white/70 text-sm">
              <span className="flex items-center gap-1.5">
                <Award className="h-4 w-4" aria-hidden="true" />
                Built at Imperial College London
              </span>
              <span className="flex items-center gap-1.5">
                <Shield className="h-4 w-4" aria-hidden="true" />
                WCAG 2.2 Aligned
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4" aria-hidden="true" />
                European Accessibility Act Ready
              </span>
            </div>
          </div>

          {/* Right side — 40% */}
          <div className="lg:col-span-2 hidden lg:block">
            <DashboardMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
