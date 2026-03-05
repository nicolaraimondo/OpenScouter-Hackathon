"use client";

import { useInView } from "@/hooks/use-in-view";
import { Button } from "@/components/ui/button";
import Link from "next/link";

function FaceVisual() {
  return (
    <svg
      viewBox="0 0 200 150"
      className="w-full h-[150px]"
      aria-hidden="true"
    >
      {/* Face outline */}
      <ellipse
        cx="100"
        cy="80"
        rx="50"
        ry="60"
        fill="none"
        stroke="#0B1D3A"
        strokeWidth="2"
        opacity="0.3"
      />
      {/* Landmark dots */}
      {[
        [80, 60],
        [120, 60],
        [85, 55],
        [95, 55],
        [105, 55],
        [115, 55],
        [100, 80],
        [90, 100],
        [100, 105],
        [110, 100],
        [75, 75],
        [125, 75],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="#00D4AA" opacity="0.8">
          <animate
            attributeName="r"
            values="2;4;2"
            dur={`${1.5 + i * 0.1}s`}
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.5;1;0.5"
            dur={`${1.5 + i * 0.1}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}
    </svg>
  );
}

function CursorVisual() {
  return (
    <svg
      viewBox="0 0 200 150"
      className="w-full h-[150px]"
      aria-hidden="true"
    >
      {/* Cursor trail */}
      <path
        d="M30 120 Q60 100, 80 80 Q100 60, 120 70 Q140 80, 160 40"
        fill="none"
        stroke="url(#cursorGradient)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.6"
      />
      <defs>
        <linearGradient id="cursorGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#00D4AA" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#00D4AA" stopOpacity="1" />
        </linearGradient>
      </defs>
      {/* Cursor pointer */}
      <path
        d="M158 38 L158 54 L163 49 L168 58 L171 56 L166 47 L172 47 Z"
        fill="#0B1D3A"
        stroke="white"
        strokeWidth="1"
      />
      {/* Rage click indicators */}
      {[
        [80, 80],
        [120, 70],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="8" fill="none" stroke="#FF6B6B" strokeWidth="2" opacity="0.6">
            <animate
              attributeName="r"
              values="5;12;5"
              dur="1.5s"
              repeatCount="indefinite"
              begin={`${i * 0.4}s`}
            />
            <animate
              attributeName="opacity"
              values="0.8;0;0.8"
              dur="1.5s"
              repeatCount="indefinite"
              begin={`${i * 0.4}s`}
            />
          </circle>
          <circle cx={x} cy={y} r="3" fill="#FF6B6B" opacity="0.8" />
        </g>
      ))}
    </svg>
  );
}

function AudioVisual() {
  return (
    <svg
      viewBox="0 0 200 150"
      className="w-full h-[150px]"
      aria-hidden="true"
    >
      {/* Waveform bars */}
      {Array.from({ length: 24 }).map((_, i) => {
        const height = 15 + Math.sin(i * 0.8) * 25 + Math.random() * 10;
        return (
          <rect
            key={i}
            x={20 + i * 7}
            y={75 - height / 2}
            width="4"
            height={height}
            rx="2"
            fill="#00D4AA"
            opacity={0.3 + (i / 24) * 0.5}
          >
            <animate
              attributeName="height"
              values={`${height};${height * 0.6};${height}`}
              dur={`${0.8 + (i % 5) * 0.2}s`}
              repeatCount="indefinite"
            />
            <animate
              attributeName="y"
              values={`${75 - height / 2};${75 - (height * 0.6) / 2};${
                75 - height / 2
              }`}
              dur={`${0.8 + (i % 5) * 0.2}s`}
              repeatCount="indefinite"
            />
          </rect>
        );
      })}
      {/* Speech bubble */}
      <rect x="100" y="110" width="80" height="28" rx="6" fill="#0B1D3A" opacity="0.1" />
      <text x="115" y="128" fill="#0B1D3A" fontSize="8" opacity="0.5">
        &quot;This is confusing...&quot;
      </text>
    </svg>
  );
}

const cards = [
  {
    title: "Facial Expression Analysis",
    headline: "Real-Time Emotion Detection",
    body: "Our DeepFace-powered facial expression engine tracks 7 core emotions \u2014 joy, frustration, surprise, confusion, anger, sadness, and neutral \u2014 frame by frame during testing sessions. See exactly when and where users experience confusion or delight.",
    techPill: "Powered by DeepFace AI \u00B7 94% accuracy \u00B7 7 emotion classifications",
    bottomLabel: "Captures: Frustration spikes, confusion moments, delight signals",
    Visual: FaceVisual,
  },
  {
    title: "Cursor & Behaviour Tracking",
    headline: "Behavioural Intelligence",
    body: "Track mouse movements, scroll patterns, rage clicks, hesitation zones, and tab-away events. Our AI correlates behaviour patterns with task difficulty to identify exactly where users get stuck \u2014 even when they don\u2019t say a word.",
    techPill: "Mouse tracking \u00B7 Scroll depth \u00B7 Rage click detection \u00B7 Hesitation mapping",
    bottomLabel: "Captures: Navigation confusion, form abandonment, attention patterns",
    Visual: CursorVisual,
  },
  {
    title: "Voiced Feedback & Transcription",
    headline: "What Users Actually Say",
    body: "Session audio is automatically transcribed and analysed for sentiment. Our AI identifies pain points, compliments, and confusion from natural speech \u2014 then cross-references with facial and behavioural data for the complete picture.",
    techPill: "Auto-transcription \u00B7 Sentiment analysis \u00B7 WCAG auto-tagging",
    bottomLabel: "Captures: Verbal frustration, think-aloud insights, accessibility barriers",
    Visual: AudioVisual,
  },
];

export function TechnologyShowcase() {
  const { ref, isInView } = useInView(0.1);

  return (
    <section id="technology" ref={ref} className="px-6 py-section md:px-12">
      <div className="max-w-content mx-auto">
        {/* Heading */}
        <div className="text-center max-w-prose mx-auto mb-16">
          <h2 className="text-h2 md:text-h1 font-heading text-foreground">
            Three Data Streams. One Complete Picture.
          </h2>
          <p className="mt-4 text-body text-medium-grey">
            Traditional testing tools give you what users say. OpenScouter
            captures what they feel, how they move, and where they struggle —
            powered by AI.
          </p>
        </div>

        {/* Three cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((card, i) => (
            <div
              key={card.title}
              className={`bg-white rounded-xl shadow-lg p-6 transition-all duration-700 hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(0,212,170,0.15)] ${
                isInView
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-6"
              }`}
              style={{ transitionDelay: `${i * 200}ms` }}
            >
              {/* Visual */}
              <div className="mb-4">
                <card.Visual />
              </div>

              {/* Content */}
              <h3 className="text-lg font-semibold font-heading text-foreground mb-2">
                {card.headline}
              </h3>
              <p className="text-sm text-medium-grey leading-relaxed mb-4">
                {card.body}
              </p>

              {/* Tech pill */}
              <span className="inline-block px-3 py-1 rounded-full bg-teal/10 text-teal text-xs font-medium mb-3">
                {card.techPill}
              </span>

              {/* Bottom label */}
              <p className="text-xs text-medium-grey/60 mt-auto">
                {card.bottomLabel}
              </p>
            </div>
          ))}
        </div>

        {/* Convergence visual */}
        <div
          className={`mt-16 text-center transition-all duration-700 delay-500 ${
            isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          {/* Arrow lines */}
          <div className="flex justify-center items-end gap-8 mb-4" aria-hidden="true">
            <div className="w-px h-8 bg-gradient-to-b from-transparent to-teal" />
            <div className="w-px h-8 bg-gradient-to-b from-transparent to-teal" />
            <div className="w-px h-8 bg-gradient-to-b from-transparent to-teal" />
          </div>

          <div className="inline-block p-6 bg-deep-navy rounded-xl text-white max-w-lg">
            <p className="text-lg font-semibold font-heading mb-2">
              → AI Accessibility Report
            </p>
            <p className="text-sm text-white/70">
              All three streams are synthesised by our AI into a single,
              actionable WCAG-mapped report — complete with severity rankings,
              fix recommendations, and video timestamps.
            </p>
            <div className="mt-4">
              <Link href="/platform/ai-reports">
                <Button
                  variant="outline"
                  className="border-teal text-teal hover:bg-teal/10"
                >
                  See a Sample Report
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
