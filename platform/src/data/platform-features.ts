import {
  MonitorSmartphone,
  ScanFace,
  MousePointerClick,
  FileBarChart,
  Chrome,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface PlatformFeatureData {
  slug: string;
  name: string;
  icon: LucideIcon;
  heroHeadline: string;
  heroSub: string;
  description: string[];
  features: { title: string; description: string }[];
  deliverables: string[];
}

export const platformFeatures: Record<string, PlatformFeatureData> = {
  "user-testing": {
    slug: "user-testing",
    name: "User Testing Tool",
    icon: MonitorSmartphone,
    heroHeadline: "Real Neurodivergent Testers Evaluate Your Site",
    heroSub:
      "Task-based testing sessions with users who experience your product differently — and find the friction your team can't see.",
    description: [
      "Our tester panel includes people with ADHD, dyslexia, autism, dyspraxia, and other neurodivergent profiles. They don't just follow scripts — they navigate your product the way real users do.",
      "Each session captures behavioural data, facial expressions, and voiced feedback while testers complete real tasks on your site.",
    ],
    features: [
      {
        title: "ND-Matched Testing",
        description:
          "Testers are matched to your product based on their neurodivergent profile, device preferences, and expertise.",
      },
      {
        title: "Task-Based Sessions",
        description:
          "Define user journeys and success criteria. Testers complete real tasks while we capture everything.",
      },
      {
        title: "Live & Async Modes",
        description:
          "Watch sessions live or review recordings later. Both modes capture the same rich data streams.",
      },
    ],
    deliverables: [
      "Video recordings of each test session",
      "Timestamped behavioural events (clicks, scrolls, navigation)",
      "Tester feedback and friction annotations",
      "AI-generated summary with WCAG-mapped issues",
    ],
  },
  "facial-analysis": {
    slug: "facial-analysis",
    name: "Facial Expression Analysis",
    icon: ScanFace,
    heroHeadline: "See the Emotions Behind the Clicks",
    heroSub:
      "AI-powered facial expression analysis captures frustration, confusion, and delight as testers navigate your product.",
    description: [
      "Traditional analytics tell you what happened. Facial expression analysis tells you how users felt. Our AI tracks micro-expressions in real-time to surface moments of frustration, confusion, and cognitive overload.",
      "Combined with behavioural data, emotion signals pinpoint exactly where your UX causes problems — not just that it does.",
    ],
    features: [
      {
        title: "Real-Time Emotion Detection",
        description:
          "Track frustration, confusion, neutral, and positive expressions as testers navigate your product.",
      },
      {
        title: "Timestamped Emotion Map",
        description:
          "Every emotion signal is linked to a specific moment, URL, and user action for precise debugging.",
      },
      {
        title: "Privacy-First Design",
        description:
          "Video is processed locally where possible. Testers consent to facial analysis and can opt out at any time.",
      },
    ],
    deliverables: [
      "Emotion timeline synced to session recording",
      "Frustration hotspot analysis per page",
      "Aggregate emotion scores across all testers",
      "AI insights correlating emotions with specific UI elements",
    ],
  },
  "behaviour-tracking": {
    slug: "behaviour-tracking",
    name: "Behaviour Tracking",
    icon: MousePointerClick,
    heroHeadline: "Every Click, Scroll, and Hesitation — Captured",
    heroSub:
      "Track cursor movements, scroll depth, rage clicks, and navigation patterns to understand how neurodivergent users actually interact with your product.",
    description: [
      "Neurodivergent users interact with websites differently. They may scroll erratically when overwhelmed, rage-click when confused, or abandon flows when cognitive load is too high.",
      "Our behaviour tracking captures these patterns and flags them automatically, giving you a clear picture of where your UX breaks down.",
    ],
    features: [
      {
        title: "Cursor & Click Heatmaps",
        description:
          "Visualise where testers click, hover, and struggle. Identify dead zones and rage-click hotspots.",
      },
      {
        title: "Scroll Depth & Speed",
        description:
          "See how far users scroll and where they stop. Detect speed changes that indicate confusion or frustration.",
      },
      {
        title: "Navigation Flow Analysis",
        description:
          "Track page-to-page journeys. Spot unexpected loops, back-button patterns, and abandoned flows.",
      },
    ],
    deliverables: [
      "Interactive heatmaps per page",
      "Click, scroll, and navigation event logs",
      "Rage click and error click detection",
      "Session replay with behaviour overlay",
    ],
  },
  "ai-reports": {
    slug: "ai-reports",
    name: "AI Reports",
    icon: FileBarChart,
    heroHeadline: "WCAG-Mapped Reports You Can Act On",
    heroSub:
      "AI analyses every session and produces prioritised, developer-ready accessibility reports with fix recommendations.",
    description: [
      "After each testing session, our AI combines behavioural data, emotional signals, and tester feedback to produce a comprehensive accessibility report.",
      "Every issue is mapped to WCAG 2.2 success criteria, prioritised by severity, and accompanied by concrete fix recommendations your developers can implement immediately.",
    ],
    features: [
      {
        title: "WCAG 2.2 Mapping",
        description:
          "Every finding is linked to the relevant WCAG success criteria with severity classification (Critical, Major, Minor).",
      },
      {
        title: "Developer-Ready Fixes",
        description:
          "Each issue includes code-level recommendations, affected selectors, and before/after examples.",
      },
      {
        title: "Executive Summary",
        description:
          "A plain-English overview for stakeholders covering overall accessibility score, top risks, and recommended next steps.",
      },
    ],
    deliverables: [
      "PDF and interactive web report",
      "WCAG compliance scorecard",
      "Prioritised issue list with fix recommendations",
      "Video clips linked to each finding",
      "Trend comparison across test rounds",
    ],
  },
  "neuro-assist": {
    slug: "neuro-assist",
    name: "Neuro Assist Extension",
    icon: Chrome,
    heroHeadline: "The Chrome Extension That Powers Every Session",
    heroSub:
      "Neuro Assist captures clicks, scrolls, facial expressions, and voice feedback in the background while testers browse naturally.",
    description: [
      "The Neuro Assist Chrome extension is the data backbone of every OpenScouter session. It runs silently in the background, capturing rich behavioural data without interfering with the tester's natural browsing.",
      "Testers install it once and forget it's there. When they start a session, the extension automatically begins recording events and streaming them to our platform.",
    ],
    features: [
      {
        title: "Zero-Friction Capture",
        description:
          "Automatic event capture for clicks, scrolls, navigation, keyboard input, and JavaScript errors.",
      },
      {
        title: "Webcam & Voice Integration",
        description:
          "Optional facial expression capture and voice-to-text feedback, all managed through the extension.",
      },
      {
        title: "Session Management",
        description:
          "Start, pause, and complete sessions directly from the extension popup. No need to switch tabs.",
      },
    ],
    deliverables: [
      "Manifest V3 Chrome extension",
      "Real-time event streaming to OpenScouter platform",
      "Local-first processing for privacy",
      "Accessible UI with neurodivergent-friendly design",
    ],
  },
};

export const platformFeatureOrder = [
  "user-testing",
  "facial-analysis",
  "behaviour-tracking",
  "ai-reports",
  "neuro-assist",
];
