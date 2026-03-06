"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  ArrowLeft,
  ScanFace,
  MousePointerClick,
  AudioLines,
  Brain,
  Zap,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Info,
  Upload,
  Users,
  FileBarChart,
  Sparkles,
} from "lucide-react";

// ─── DEMO STEPS ───────────────────────────────────────────────

type DemoStep =
  | "data-model"
  | "emotion"
  | "behaviour"
  | "ai-analysis"
  | "get-started";

const STEP_ORDER: DemoStep[] = [
  "data-model",
  "emotion",
  "behaviour",
  "ai-analysis",
  "get-started",
];

const STEP_LABELS: Record<DemoStep, string> = {
  "data-model": "Data Streams",
  emotion: "Emotion AI",
  behaviour: "Behaviour",
  "ai-analysis": "AI Analysis",
  "get-started": "Get Started",
};

// ─── ANIMATED VISUALS ─────────────────────────────────────────

function FaceVisualLarge() {
  return (
    <svg viewBox="0 0 300 250" className="w-full h-[250px]" aria-hidden="true">
      {/* Face outline */}
      <ellipse
        cx="150"
        cy="130"
        rx="75"
        ry="90"
        fill="none"
        stroke="rgba(255,255,255,0.15)"
        strokeWidth="2"
      />
      {/* Inner face structure lines */}
      <line
        x1="110"
        y1="105"
        x2="140"
        y2="105"
        stroke="rgba(0,212,170,0.3)"
        strokeWidth="1"
      />
      <line
        x1="160"
        y1="105"
        x2="190"
        y2="105"
        stroke="rgba(0,212,170,0.3)"
        strokeWidth="1"
      />
      {/* Nose line */}
      <line
        x1="150"
        y1="110"
        x2="150"
        y2="150"
        stroke="rgba(0,212,170,0.2)"
        strokeWidth="1"
      />
      {/* Mouth curve */}
      <path
        d="M125 170 Q150 185 175 170"
        fill="none"
        stroke="rgba(0,212,170,0.3)"
        strokeWidth="1.5"
      />
      {/* Landmark dots with animations */}
      {[
        [120, 100],
        [180, 100],
        [110, 95],
        [130, 95],
        [170, 95],
        [190, 95],
        [150, 130],
        [150, 150],
        [135, 170],
        [150, 175],
        [165, 170],
        [100, 120],
        [200, 120],
        [115, 145],
        [185, 145],
        [140, 110],
        [160, 110],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" fill="#00D4AA" opacity="0.7">
          <animate
            attributeName="r"
            values="2.5;5;2.5"
            dur={`${1.5 + i * 0.08}s`}
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.4;1;0.4"
            dur={`${1.5 + i * 0.08}s`}
            repeatCount="indefinite"
          />
        </circle>
      ))}
      {/* Connection lines between landmarks */}
      {[
        [120, 100, 110, 95],
        [120, 100, 130, 95],
        [180, 100, 170, 95],
        [180, 100, 190, 95],
        [100, 120, 115, 145],
        [200, 120, 185, 145],
      ].map(([x1, y1, x2, y2], i) => (
        <line
          key={`l-${i}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="#00D4AA"
          strokeWidth="1"
          opacity="0.2"
        >
          <animate
            attributeName="opacity"
            values="0.1;0.4;0.1"
            dur="2s"
            repeatCount="indefinite"
            begin={`${i * 0.3}s`}
          />
        </line>
      ))}
      {/* Label */}
      <text x="150" y="240" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="10" fontFamily="monospace">
        17 facial landmarks · real-time tracking
      </text>
    </svg>
  );
}

function CursorVisualLarge() {
  return (
    <svg viewBox="0 0 400 250" className="w-full h-[250px]" aria-hidden="true">
      {/* Mock page layout */}
      <rect x="20" y="10" width="360" height="220" rx="8" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      {/* Nav bar */}
      <rect x="20" y="10" width="360" height="30" rx="8" fill="rgba(255,255,255,0.05)" />
      <rect x="30" y="20" width="50" height="10" rx="3" fill="rgba(255,255,255,0.1)" />
      <rect x="260" y="20" width="30" height="10" rx="3" fill="rgba(255,255,255,0.08)" />
      <rect x="300" y="20" width="30" height="10" rx="3" fill="rgba(255,255,255,0.08)" />
      <rect x="340" y="20" width="30" height="10" rx="3" fill="rgba(255,255,255,0.08)" />
      {/* Content blocks */}
      <rect x="30" y="50" width="160" height="60" rx="4" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.06)" />
      <rect x="200" y="50" width="170" height="60" rx="4" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.06)" />
      <rect x="30" y="120" width="340" height="40" rx="4" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.06)" />
      {/* Button */}
      <rect x="30" y="170" width="80" height="24" rx="4" fill="rgba(0,212,170,0.15)" stroke="rgba(0,212,170,0.3)" />
      <text x="70" y="186" textAnchor="middle" fill="#00D4AA" fontSize="8" fontFamily="monospace">Submit</text>

      {/* Cursor trail */}
      <path
        d="M60 80 Q90 75, 120 90 Q160 110, 200 85 Q240 60, 280 95 Q310 120, 340 100"
        fill="none"
        stroke="url(#demoTrailGrad)"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
        strokeDasharray="300"
        strokeDashoffset="300"
      >
        <animate attributeName="stroke-dashoffset" values="300;0" dur="3s" repeatCount="indefinite" />
      </path>
      <defs>
        <linearGradient id="demoTrailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#00D4AA" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#00D4AA" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Heatmap spots */}
      {[
        { x: 110, y: 80, size: 40, opacity: 0.4 },
        { x: 280, y: 90, size: 50, opacity: 0.6 },
        { x: 60, y: 180, size: 35, opacity: 0.5 },
      ].map((spot, i) => (
        <circle key={i} cx={spot.x} cy={spot.y} r={spot.size / 2} fill={`rgba(255,107,107,${spot.opacity})`} filter="url(#blur)">
          <animate attributeName="r" values={`${spot.size / 2 - 3};${spot.size / 2 + 3};${spot.size / 2 - 3}`} dur="2.5s" repeatCount="indefinite" begin={`${i * 0.5}s`} />
        </circle>
      ))}
      <defs>
        <filter id="blur"><feGaussianBlur stdDeviation="8" /></filter>
      </defs>

      {/* Rage click indicator */}
      <g>
        <circle cx="280" cy="90" r="8" fill="none" stroke="#FF6B6B" strokeWidth="2" opacity="0.8">
          <animate attributeName="r" values="6;18;6" dur="1.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.8;0;0.8" dur="1.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="280" cy="90" r="3" fill="#FF6B6B" />
      </g>

      {/* Hesitation marker */}
      <g>
        <circle cx="60" cy="180" r="4" fill="none" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="3 2">
          <animate attributeName="r" values="8;14;8" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.6;0.2;0.6" dur="2s" repeatCount="indefinite" />
        </circle>
        <text x="60" y="200" textAnchor="middle" fill="#FBBF24" fontSize="7" fontFamily="monospace" opacity="0.7">hesitation</text>
      </g>

      {/* Scroll depth bar */}
      <rect x="385" y="10" width="4" height="220" rx="2" fill="rgba(255,255,255,0.05)" />
      <rect x="385" y="10" width="4" height="140" rx="2" fill="rgba(0,212,170,0.3)">
        <animate attributeName="height" values="60;140;90;140" dur="4s" repeatCount="indefinite" />
      </rect>

      {/* Labels */}
      <text x="385" y="244" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="6" fontFamily="monospace">scroll</text>
    </svg>
  );
}

function AudioVisualLarge() {
  return (
    <svg viewBox="0 0 400 200" className="w-full h-[200px]" aria-hidden="true">
      {/* Waveform */}
      {Array.from({ length: 40 }).map((_, i) => {
        const height = 20 + Math.sin(i * 0.6) * 30 + Math.cos(i * 0.3) * 15;
        return (
          <rect
            key={i}
            x={20 + i * 9}
            y={80 - height / 2}
            width="5"
            height={height}
            rx="2.5"
            fill="#00D4AA"
            opacity={0.2 + (i / 40) * 0.6}
          >
            <animate
              attributeName="height"
              values={`${height};${height * 0.4};${height}`}
              dur={`${0.6 + (i % 7) * 0.15}s`}
              repeatCount="indefinite"
            />
            <animate
              attributeName="y"
              values={`${80 - height / 2};${80 - (height * 0.4) / 2};${80 - height / 2}`}
              dur={`${0.6 + (i % 7) * 0.15}s`}
              repeatCount="indefinite"
            />
          </rect>
        );
      })}
      {/* Speech bubbles */}
      <rect x="30" y="140" width="120" height="28" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" />
      <text x="40" y="158" fill="rgba(255,255,255,0.5)" fontSize="9" fontFamily="monospace">
        &quot;This button is confusing&quot;
      </text>
      {/* Sentiment tag */}
      <rect x="165" y="145" width="60" height="18" rx="9" fill="rgba(255,107,107,0.15)" stroke="rgba(255,107,107,0.3)" />
      <text x="195" y="157" textAnchor="middle" fill="#FF6B6B" fontSize="8" fontFamily="monospace">frustrated</text>

      <rect x="250" y="140" width="110" height="28" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" />
      <text x="260" y="158" fill="rgba(255,255,255,0.5)" fontSize="9" fontFamily="monospace">
        &quot;Oh, I see — nice!&quot;
      </text>
      <rect x="370" y="145" width="45" height="18" rx="9" fill="rgba(0,212,170,0.15)" stroke="rgba(0,212,170,0.3)" />
      <text x="392" y="157" textAnchor="middle" fill="#00D4AA" fontSize="8" fontFamily="monospace">positive</text>

      {/* WCAG tag */}
      <rect x="30" y="178" width="85" height="16" rx="8" fill="rgba(0,212,170,0.1)" />
      <text x="72" y="189" textAnchor="middle" fill="#00D4AA" fontSize="7" fontFamily="monospace">WCAG 3.3.1 tagged</text>
    </svg>
  );
}

// ─── STEP COMPONENTS ──────────────────────────────────────────

function StepDataModel() {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-10 overflow-y-auto">
      <div className="max-w-4xl w-full space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="outline" className="text-teal border-teal/30 text-xs">
            Three simultaneous data streams
          </Badge>
          <h2 className="text-2xl md:text-3xl font-heading text-white">
            While your tester explores your product, OpenScouter captures everything
          </h2>
          <p className="text-sm text-white/50 max-w-lg mx-auto">
            Real neurodivergent testers use your site. Our platform records three rich data layers simultaneously — no setup, no plugins.
          </p>
        </div>

        {/* Three stream cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: ScanFace,
              title: "Facial Expression",
              desc: "DeepFace AI tracks 7 emotions at 94% accuracy via webcam",
              detail: "Frustration · Confusion · Joy · Surprise · Anger · Sadness · Neutral",
              color: "teal",
            },
            {
              icon: MousePointerClick,
              title: "Cursor & Behaviour",
              desc: "Mouse movements, scroll depth, rage clicks, hesitation zones",
              detail: "Click paths · Scroll maps · Rage clicks · Tab-away events",
              color: "teal",
            },
            {
              icon: AudioLines,
              title: "Voice & Feedback",
              desc: "Auto-transcribed speech with real-time sentiment analysis",
              detail: "Transcription · Sentiment · Pain points · WCAG auto-tagging",
              color: "teal",
            },
          ].map((stream, i) => (
            <div
              key={stream.title}
              className="relative p-5 rounded-xl bg-white/5 border border-white/10 hover:border-teal/30 transition-all duration-500 group"
              style={{ animationDelay: `${i * 150}ms` }}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal/10">
                  <stream.icon className="h-5 w-5 text-teal" />
                </div>
                <h3 className="text-sm font-semibold text-white">{stream.title}</h3>
              </div>
              <p className="text-sm text-white/60 mb-3">{stream.desc}</p>
              <p className="text-xs text-white/30 font-mono">{stream.detail}</p>
              {/* Animated pulse dot */}
              <div className="absolute top-3 right-3">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal" />
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Convergence arrow */}
        <div className="flex flex-col items-center gap-3" aria-hidden="true">
          <div className="flex items-end gap-12">
            <div className="w-px h-10 bg-gradient-to-b from-transparent to-teal" />
            <div className="w-px h-10 bg-gradient-to-b from-transparent to-teal" />
            <div className="w-px h-10 bg-gradient-to-b from-transparent to-teal" />
          </div>
          <div className="flex items-center gap-3 px-6 py-3 rounded-xl bg-teal/10 border border-teal/20">
            <Brain className="h-5 w-5 text-teal" />
            <span className="text-sm font-semibold text-teal">AI Engine</span>
            <Zap className="h-4 w-4 text-teal/60" />
          </div>
          <div className="w-px h-6 bg-gradient-to-b from-teal to-transparent" />
          <p className="text-xs text-white/30 font-mono">→ WCAG-mapped accessibility report</p>
        </div>
      </div>
    </div>
  );
}

function StepEmotion() {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-10 overflow-y-auto">
      <div className="max-w-5xl w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="outline" className="text-teal border-teal/30 text-xs">
            <ScanFace className="h-3 w-3 mr-1" />
            Facial Expression Analysis
          </Badge>
          <h2 className="text-2xl md:text-3xl font-heading text-white">
            See exactly where users struggle
          </h2>
          <p className="text-sm text-white/50 max-w-lg mx-auto">
            DeepFace AI detects 7 emotions at 94% accuracy — mapping frustration and confusion to specific moments in the session
          </p>
        </div>

        {/* Dashboard mockup */}
        <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm overflow-hidden">
          {/* Browser chrome */}
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border-b border-white/10">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-400/60" />
            </div>
            <div className="flex-1 mx-8">
              <div className="h-5 rounded bg-white/10 text-[10px] text-white/40 flex items-center justify-center font-mono">
                openscouter.com/session/live
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Emotion gauges row */}
            <div className="space-y-3">
              <p className="text-xs font-medium text-white/40 uppercase tracking-wider">
                Emotion Analysis — Real-time
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { label: "Frustration", value: 72, color: "#FF6B6B" },
                  { label: "Confusion", value: 58, color: "#FBBF24" },
                  { label: "Neutral", value: 35, color: "#9CA3AF" },
                  { label: "Joy", value: 12, color: "#00D4AA" },
                ].map((emotion) => (
                  <div key={emotion.label} className="text-center">
                    <div className="relative w-20 h-20 mx-auto mb-2">
                      <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                        <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke={emotion.color}
                          strokeWidth="2.5"
                          strokeDasharray={`${emotion.value} ${100 - emotion.value}`}
                          strokeLinecap="round"
                        >
                          <animate attributeName="stroke-dasharray" from="0 100" to={`${emotion.value} ${100 - emotion.value}`} dur="1.5s" fill="freeze" />
                        </circle>
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-white">
                        {emotion.value}%
                      </span>
                    </div>
                    <p className="text-xs text-white/50">{emotion.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Emotion timeline */}
            <div className="space-y-3">
              <p className="text-xs font-medium text-white/40 uppercase tracking-wider">
                Emotion Timeline — 45 min session
              </p>
              <div className="relative h-24 rounded-lg bg-white/5 border border-white/10 overflow-hidden">
                {/* Time axis labels */}
                <div className="absolute bottom-1 left-0 right-0 flex justify-between px-3">
                  {["0:00", "5:00", "10:00", "15:00", "20:00", "25:00", "30:00", "35:00", "40:00", "45:00"].map((t) => (
                    <span key={t} className="text-[7px] text-white/20 font-mono">{t}</span>
                  ))}
                </div>
                {/* Frustration line */}
                <svg viewBox="0 0 400 80" className="w-full h-[76px]" preserveAspectRatio="none">
                  <path
                    d="M0 60 Q40 55, 80 40 Q120 50, 160 25 Q200 15, 240 20 Q280 30, 320 10 Q360 15, 400 20"
                    fill="none"
                    stroke="#FF6B6B"
                    strokeWidth="2"
                    opacity="0.7"
                  >
                    <animate attributeName="stroke-dashoffset" from="800" to="0" dur="2s" fill="freeze" />
                  </path>
                  {/* Confusion line */}
                  <path
                    d="M0 65 Q40 60, 80 55 Q120 45, 160 50 Q200 35, 240 40 Q280 55, 320 30 Q360 35, 400 40"
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="2"
                    opacity="0.5"
                  />
                  {/* Joy line */}
                  <path
                    d="M0 70 Q40 72, 80 68 Q120 70, 160 72 Q200 65, 240 60 Q280 58, 320 70 Q360 72, 400 65"
                    fill="none"
                    stroke="#00D4AA"
                    strokeWidth="2"
                    opacity="0.4"
                  />
                  {/* Spike markers */}
                  <circle cx="160" cy="25" r="4" fill="#FF6B6B" opacity="0.9">
                    <animate attributeName="r" values="3;6;3" dur="1.5s" repeatCount="indefinite" />
                  </circle>
                  <circle cx="320" cy="10" r="4" fill="#FF6B6B" opacity="0.9">
                    <animate attributeName="r" values="3;6;3" dur="1.5s" repeatCount="indefinite" begin="0.5s" />
                  </circle>
                </svg>
                {/* Legend */}
                <div className="absolute top-2 right-3 flex items-center gap-3">
                  <span className="flex items-center gap-1 text-[8px] text-white/40"><span className="w-2 h-0.5 bg-[#FF6B6B] inline-block" /> Frustration</span>
                  <span className="flex items-center gap-1 text-[8px] text-white/40"><span className="w-2 h-0.5 bg-[#FBBF24] inline-block" /> Confusion</span>
                  <span className="flex items-center gap-1 text-[8px] text-white/40"><span className="w-2 h-0.5 bg-[#00D4AA] inline-block" /> Joy</span>
                </div>
              </div>
            </div>

            {/* Face visual + insight */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <FaceVisualLarge />
              <div className="space-y-3 p-4 rounded-lg bg-white/5 border border-white/10">
                <p className="text-xs font-medium text-white/40 uppercase tracking-wider">AI Insight</p>
                <p className="text-sm text-white/70 leading-relaxed">
                  &quot;Frustration spiked at <span className="text-[#FF6B6B] font-medium">15:23</span> when the tester encountered the date picker — facial expression shifted from neutral to frustrated within 2 seconds. Correlated with 3 rage clicks on the calendar widget.&quot;
                </p>
                <Badge variant="outline" className="text-[10px] border-[#FF6B6B]/30 text-[#FF6B6B]">
                  WCAG 2.4.7 — Focus indicator missing
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepBehaviour() {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-10 overflow-y-auto">
      <div className="max-w-5xl w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="outline" className="text-teal border-teal/30 text-xs">
            <MousePointerClick className="h-3 w-3 mr-1" />
            Cursor & Behaviour Tracking
          </Badge>
          <h2 className="text-2xl md:text-3xl font-heading text-white">
            Every click, scroll, and hesitation — mapped
          </h2>
          <p className="text-sm text-white/50 max-w-lg mx-auto">
            Revealing patterns invisible to traditional testing — where users get stuck, rage click, or silently abandon
          </p>
        </div>

        {/* Main visual */}
        <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border-b border-white/10">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-green-400/60" />
            </div>
            <div className="flex-1 mx-8">
              <div className="h-5 rounded bg-white/10 text-[10px] text-white/40 flex items-center justify-center font-mono">
                nhs.uk/booking — behaviour overlay
              </div>
            </div>
          </div>

          <div className="p-6">
            <CursorVisualLarge />
          </div>
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Rage Clicks", value: "7", sub: "on calendar widget", color: "#FF6B6B" },
            { label: "Hesitation Zones", value: "4", sub: "avg 8.2s pause", color: "#FBBF24" },
            { label: "Scroll Depth", value: "62%", sub: "never reached footer", color: "#00D4AA" },
            { label: "Tab-Away Events", value: "3", sub: "searching for help", color: "#A78BFA" },
          ].map((metric) => (
            <div key={metric.label} className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
              <p className="text-2xl font-bold" style={{ color: metric.color }}>{metric.value}</p>
              <p className="text-xs font-medium text-white/60 mt-1">{metric.label}</p>
              <p className="text-[10px] text-white/30 mt-0.5">{metric.sub}</p>
            </div>
          ))}
        </div>

        {/* Voice analysis */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AudioLines className="h-4 w-4 text-teal" />
            <p className="text-xs font-medium text-white/40 uppercase tracking-wider">
              Voice Analysis — synced with behaviour data
            </p>
          </div>
          <AudioVisualLarge />
        </div>
      </div>
    </div>
  );
}

function StepAIAnalysis() {
  const [visibleFindings, setVisibleFindings] = useState(0);
  const [score, setScore] = useState(0);

  useEffect(() => {
    // Animate findings appearing one by one
    const findingTimers = MOCK_FINDINGS.map((_, i) =>
      setTimeout(() => setVisibleFindings(i + 1), 600 + i * 800)
    );
    // Animate score
    const scoreTimer = setInterval(() => {
      setScore((prev) => {
        if (prev >= 62) {
          clearInterval(scoreTimer);
          return 62;
        }
        return prev + 1;
      });
    }, 30);
    return () => {
      findingTimers.forEach(clearTimeout);
      clearInterval(scoreTimer);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-10 overflow-y-auto">
      <div className="max-w-5xl w-full space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="outline" className="text-teal border-teal/30 text-xs">
            <Brain className="h-3 w-3 mr-1" />
            AI-Powered Analysis
          </Badge>
          <h2 className="text-2xl md:text-3xl font-heading text-white">
            Three data streams → one actionable report
          </h2>
          <p className="text-sm text-white/50 max-w-lg mx-auto">
            Our AI cross-references facial expression, behaviour, and voice data against WCAG 2.2 guidelines to surface issues no scanner can find
          </p>
        </div>

        {/* Flow visualization */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8">
          {/* Source badges */}
          <div className="flex md:flex-col gap-3">
            {[
              { icon: ScanFace, label: "Face" },
              { icon: MousePointerClick, label: "Cursor" },
              { icon: AudioLines, label: "Voice" },
            ].map((src) => (
              <div key={src.label} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10">
                <src.icon className="h-4 w-4 text-teal" />
                <span className="text-xs text-white/60">{src.label}</span>
              </div>
            ))}
          </div>

          {/* Arrow */}
          <div className="hidden md:flex items-center">
            <div className="w-12 h-px bg-gradient-to-r from-teal/20 to-teal" />
            <ArrowRight className="h-4 w-4 text-teal -ml-1" />
          </div>
          <div className="md:hidden">
            <div className="h-6 w-px bg-gradient-to-b from-teal/20 to-teal mx-auto" />
          </div>

          {/* AI Engine */}
          <div className="flex items-center gap-3 px-6 py-4 rounded-xl bg-teal/10 border border-teal/30">
            <Brain className="h-6 w-6 text-teal" />
            <div>
              <p className="text-sm font-semibold text-teal">AI Analysis Engine</p>
              <p className="text-[10px] text-teal/60 font-mono">WCAG 2.2 · Cross-referencing</p>
            </div>
            <Sparkles className="h-4 w-4 text-teal/60 animate-pulse" />
          </div>

          {/* Arrow */}
          <div className="hidden md:flex items-center">
            <div className="w-12 h-px bg-gradient-to-r from-teal to-teal/20" />
            <ArrowRight className="h-4 w-4 text-teal/40 -ml-1" />
          </div>
          <div className="md:hidden">
            <div className="h-6 w-px bg-gradient-to-b from-teal to-teal/20 mx-auto" />
          </div>

          {/* Score */}
          <div className="flex flex-col items-center gap-2 p-5 rounded-xl bg-white/5 border border-white/10">
            <div className="relative w-20 h-20">
              <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke={score < 50 ? "#FF6B6B" : score < 70 ? "#FBBF24" : "#00D4AA"}
                  strokeWidth="2.5"
                  strokeDasharray={`${score} ${100 - score}`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white">
                {score}
              </span>
            </div>
            <p className="text-xs text-white/40">Accessibility Score</p>
          </div>
        </div>

        {/* Findings list */}
        <div className="rounded-xl border border-white/10 bg-white/5 overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10">
            <p className="text-xs font-medium text-white/40 uppercase tracking-wider">
              Findings ({visibleFindings}/{MOCK_FINDINGS.length})
            </p>
          </div>
          <div className="divide-y divide-white/5">
            {MOCK_FINDINGS.map((finding, i) => {
              const Icon = finding.severity === "critical" ? AlertCircle : finding.severity === "major" ? AlertTriangle : Info;
              return (
                <div
                  key={i}
                  className={`px-5 py-4 transition-all duration-500 ${
                    i < visibleFindings ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant={
                          finding.severity === "critical"
                            ? "destructive"
                            : finding.severity === "major"
                            ? "warning"
                            : "secondary"
                        }
                        className="gap-1 text-[10px]"
                      >
                        <Icon className="h-3 w-3" />
                        {finding.severity}
                      </Badge>
                      <span className="text-[10px] font-mono text-teal">WCAG {finding.wcag}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white">{finding.title}</p>
                      <p className="text-xs text-white/40 mt-1">{finding.description}</p>
                    </div>
                    {/* Data source icons */}
                    <div className="flex items-center gap-1 shrink-0">
                      {finding.sources.map((src, j) => {
                        const SrcIcon = src === "face" ? ScanFace : src === "cursor" ? MousePointerClick : AudioLines;
                        return <SrcIcon key={j} className="h-3.5 w-3.5 text-white/20" />;
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function StepGetStarted() {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-10 overflow-y-auto">
      <div className="max-w-3xl w-full space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="outline" className="text-teal border-teal/30 text-xs">
            <Zap className="h-3 w-3 mr-1" />
            No setup required
          </Badge>
          <h2 className="text-2xl md:text-3xl font-heading text-white">
            From signup to insights in 48 hours
          </h2>
          <p className="text-sm text-white/50 max-w-lg mx-auto">
            No SDK integration, no code changes, no plugin installs. Just describe what you want tested.
          </p>
        </div>

        {/* Three steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: "01",
              icon: Upload,
              title: "Upload your brief",
              desc: "Describe the user flows you want tested. Add your URL and any specific WCAG criteria.",
            },
            {
              step: "02",
              icon: Users,
              title: "Testers evaluate",
              desc: "Matched neurodivergent testers explore your product while our AI captures all three data streams.",
            },
            {
              step: "03",
              icon: FileBarChart,
              title: "Get your report",
              desc: "Receive a WCAG-mapped accessibility report with severity rankings, fix recommendations, and video clips.",
            },
          ].map((item, i) => (
            <div key={item.step} className="relative p-6 rounded-xl bg-white/5 border border-white/10">
              {/* Step number */}
              <span className="text-4xl font-heading font-bold text-teal/10 absolute top-3 right-4">
                {item.step}
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal/10 mb-4">
                <item.icon className="h-5 w-5 text-teal" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-2">{item.title}</h3>
              <p className="text-xs text-white/50 leading-relaxed">{item.desc}</p>
              {/* Connector line on desktop */}
              {i < 2 && (
                <div className="hidden md:block absolute top-1/2 -right-3 w-6 h-px bg-gradient-to-r from-teal/30 to-teal/10" />
              )}
            </div>
          ))}
        </div>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/register">
            <Button size="lg" className="bg-teal hover:bg-teal/90 text-white gap-2 text-base px-8 py-3">
              Start Free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <a href="mailto:hello@openscouter.com">
            <Button variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10 text-base px-8 py-3">
              Talk to Us
            </Button>
          </a>
        </div>

        {/* Trust signals */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-white/30 text-xs">
          <span className="flex items-center gap-1.5">
            <CheckCircle className="h-3.5 w-3.5" />
            No credit card required
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle className="h-3.5 w-3.5" />
            WCAG 2.2 aligned
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle className="h-3.5 w-3.5" />
            Results in 48 hours
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── MOCK DATA ────────────────────────────────────────────────

const MOCK_FINDINGS = [
  {
    severity: "critical" as const,
    wcag: "3.3.1",
    title: "Form errors not announced to screen readers",
    description: "Validation errors appear visually but aren't associated with fields via aria-describedby.",
    sources: ["face", "voice"] as const,
  },
  {
    severity: "critical" as const,
    wcag: "2.4.7",
    title: "Focus indicator missing on date picker",
    description: "No visible focus ring on calendar cells — keyboard users can't track selection.",
    sources: ["cursor", "face"] as const,
  },
  {
    severity: "major" as const,
    wcag: "1.4.3",
    title: "Insufficient contrast on disabled dates",
    description: "Disabled dates use 2.8:1 contrast ratio, below the 4.5:1 WCAG AA minimum.",
    sources: ["cursor"] as const,
  },
  {
    severity: "major" as const,
    wcag: "3.2.2",
    title: "Multi-step form lacks progress indicator",
    description: "No step counter visible — testers with ADHD reported feeling lost in the flow.",
    sources: ["face", "voice", "cursor"] as const,
  },
  {
    severity: "minor" as const,
    wcag: "3.1.5",
    title: "Medical terminology without plain language",
    description: "Terms like 'triage assessment' appear without explanation — confusing for testers with dyslexia.",
    sources: ["voice"] as const,
  },
];

// ─── MAIN DEMO PAGE ──────────────────────────────────────────

export default function DemoPage() {
  const [step, setStep] = useState<DemoStep>("data-model");
  const stepIndex = STEP_ORDER.indexOf(step);

  return (
    <div className="flex h-screen flex-col bg-deep-navy">
      {/* Top bar */}
      <header className="flex h-14 items-center justify-between border-b border-white/10 px-4 shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal text-white font-semibold text-xs">
              OS
            </div>
            <span className="text-xs font-semibold text-white">
              OpenScouter
            </span>
          </Link>
          <Badge variant="outline" className="text-[10px] border-teal/30 text-teal ml-2">
            INTERACTIVE DEMO
          </Badge>
        </div>

        {/* Step navigation */}
        <div className="hidden md:flex items-center gap-0.5">
          {STEP_ORDER.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                step === s
                  ? "bg-teal text-white"
                  : i < stepIndex
                  ? "text-teal/60 hover:text-teal"
                  : "text-white/40 hover:text-white/70"
              }`}
            >
              {i + 1}. {STEP_LABELS[s]}
            </button>
          ))}
        </div>

        {/* Mobile step indicator */}
        <div className="md:hidden text-xs text-white/50">
          {stepIndex + 1} / {STEP_ORDER.length}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => {
              if (stepIndex > 0) setStep(STEP_ORDER[stepIndex - 1]);
            }}
            className="inline-flex items-center gap-1 px-3 h-8 text-xs font-medium rounded-lg border border-white/10 bg-transparent text-white/70 hover:text-white hover:border-white/20 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <button
            type="button"
            disabled={stepIndex === STEP_ORDER.length - 1}
            onClick={() => {
              if (stepIndex < STEP_ORDER.length - 1)
                setStep(STEP_ORDER[stepIndex + 1]);
            }}
            className="inline-flex items-center gap-1 px-3 h-8 text-xs font-medium rounded-lg bg-teal text-white hover:bg-teal/90 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <span className="hidden sm:inline">Next</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {step === "data-model" && <StepDataModel />}
        {step === "emotion" && <StepEmotion />}
        {step === "behaviour" && <StepBehaviour />}
        {step === "ai-analysis" && <StepAIAnalysis />}
        {step === "get-started" && <StepGetStarted />}
      </div>
    </div>
  );
}
