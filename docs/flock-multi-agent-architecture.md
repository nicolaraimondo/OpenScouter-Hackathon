# OpenScouter: FLock-Powered Multi-Agent AI Architecture

## Overview

OpenScouter uses **FLock.io as its direct AI backbone** — no middleware LLM layer, no proxy. Every AI call goes straight from our Next.js API routes to the FLock API endpoint, using an OpenAI-compatible interface with a primary/fallback model strategy.

This document describes how 4 AI agents power the end-to-end accessibility tester journey, from job notification through to the final client report.

---

## FLock Integration

| Parameter | Value |
|-----------|-------|
| **Endpoint** | `https://api.flock.io/v1/chat/completions` |
| **Auth** | `x-litellm-api-key` header |
| **Primary Model** | `MiniMax/MiniMax M2.1` (230B MoE, 10B activated — optimised for agentic workflows) |
| **Fallback Model** | `kimi-k2-thinking` (Kimi K2 Thinking — reasoning-heavy backup) |
| **Protocol** | OpenAI Chat Completions API (compatible) |

### Model Strategy

Every agent uses a **primary/fallback pattern**:

1. Try the primary model (MiniMax M2.1 — agentic/coding optimised, low latency, $0.30/$1.20 per M tokens)
2. If it fails, automatically retry with the fallback (Kimi K2 Thinking — deeper reasoning)
3. Track `usedFallback: boolean` for observability

This is implemented in `agent-runner.ts` via the `runAgent()` function. Both models are served through FLock's unified API — no provider switching needed.

```
FlockProvider (singleton)
    |
    v
runAgent(config, messages, options)
    |
    ├── Try primary: MiniMax/MiniMax M2.1
    |       |
    |       ├── Success → return {content, model, usedFallback: false}
    |       └── Fail → fallback
    |
    └── Try fallback: kimi-k2-thinking
            |
            └── return {content, model, usedFallback: true}
```

---

## The 4 AI Stages in the Tester Journey

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        OPENSCOUTER TESTER JOURNEY                       │
│                                                                         │
│  Stage 1          Stage 2          Stage 3           Stage 4            │
│  ────────         ────────         ────────          ────────           │
│  Job Notify   →   AI Companion →   Tester Review  →  Report Pipeline   │
│  (Telegram)       (Agent 1)        (Agent 2 + UI)    (Agent 3 + 4)     │
│                                                                         │
│  Tester gets      AI guides        AI generates       Technical report  │
│  job offer via    tester during    non-technical       generated after   │
│  Telegram with    live session     notes; tester       tester confirms;  │
│  accept/decline   with real-time   reviews, edits,    master agent      │
│  buttons          accessibility    and confirms via   aggregates all    │
│                   guidance         extension overlay   testers' reports  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### Stage 1: Job Notification (Telegram)

**Channel:** Telegram Bot
**AI Status:** Template-based (FLock personalization planned for v2)

When a business publishes a job, the platform matches testers by neurodivergent profile categories and sends job offers via Telegram with inline accept/decline buttons.

**Current flow:**
1. `POST /api/telegram/job-notify` finds matching testers
2. Creates `sessions` (status: `scheduled`) + 24h `session_tokens`
3. Sends Telegram message with job details + accept/decline keyboard
4. Tester accepts → receives session link with auth token

**Future (v2):** FLock generates personalised job descriptions based on tester profile and job context.

**Files:**
- `platform/src/app/api/telegram/job-notify/route.ts`
- `platform/src/app/api/telegram/webhook/route.ts`
- `platform/src/lib/telegram/bot.ts`

---

### Stage 2: Live Session AI Companion (Agent 1 — Chat Guide)

**Agent:** `chatGuide`
**Endpoint:** `POST /api/ai`
**System Prompt:** `LATCH_GUIDE_SYSTEM`

During live testing, Agent 1 acts as a real-time accessibility testing companion. The tester can chat with the AI while testing, and the AI:

- Guides testers through assigned tasks step by step
- Asks clarifying questions about their experience
- Flags potential accessibility issues from session data
- Uses simple, direct language — adapts to the tester's pace
- Notes issues with WCAG criterion references for downstream agents

**Data received in real-time:**
- Current task and progress
- Facial expression analysis (emotions detected via webcam)
- Voice transcript segments
- Browser interaction events (clicks, scrolls, navigation, keyboard)

**Token efficiency:** Keeps last 10 messages in context window. Notes are persisted to `session_notes` table for Agent 2.

**Files:**
- `platform/src/app/api/ai/route.ts`
- `platform/src/lib/ai/prompts.ts` (LATCH_GUIDE_SYSTEM)
- `extension/src/modules/realtime-notes.js` (displays live notes to tester)

---

### Stage 3: Post-Session Tester Review (Agent 2 — Analyst + Extension UI)

**Agent:** `analyst`
**Endpoint:** `POST /api/sessions/{id}/analyze`
**System Prompt:** `SESSION_NOTE_SYSTEM`
**Review UI:** `extension/src/modules/notes-review-overlay.js`

After the session ends, Agent 2 performs a comprehensive analysis by correlating 3 data streams:

**Analysis Pipeline:**
```
Session Events (clicks, scrolls, navigation)  ─┐
Facial Snapshots (emotions per element)        ─┼──→ Element Profiles ──→ Agent 2
Voice Segments (transcribed speech)            ─┘        (top 10)          │
                                                                           v
                                                         Timeline      Non-technical
                                                      (30s buckets)     notes (max 8)
```

**Element Profile Building:**
For each interacted element, Agent 2 receives:
- Rage clicks, total clicks, scroll-before count, tab navigations
- Whether it has ARIA labels, roles, or inputs without labels
- Emotion distribution (weighted: angry, fear, sad, disgust)
- Associated speech snippets from the tester

**Output:** JSON array of accessibility notes with `{content, severity, wcag_criterion}`

**Tester Review Flow:**
After Agent 2 generates notes, the Chrome extension displays them in a full-screen overlay:

1. Notes shown with friendly labels: "Big deal" (critical), "Worth fixing" (major), "Small thing" (minor), "Just a thought" (info)
2. Tester can **tap-to-edit** any note inline
3. Tester can **add new observations** ("+ Something else I noticed")
4. Two actions: **"Looks good!"** (confirm) or **"Skip for now"**
5. Edits and additions saved via `PATCH /api/sessions/{id}/notes`
6. Session marked as `notes_confirmed = true` upon confirmation

**This is the human-in-the-loop checkpoint** — no technical report generates until the tester confirms their notes are accurate.

**Files:**
- `platform/src/app/api/sessions/[id]/analyze/route.ts`
- `platform/src/app/api/sessions/[id]/notes/route.ts` (GET + PATCH)
- `extension/src/modules/notes-review-overlay.js`
- `extension/src/content.js` (session lifecycle, lines 287-425)

---

### Stage 4: Technical Report Pipeline (Agent 3 — Report Writer + Agent 4 — Synthesizer)

**Agents:** `reportWriter` (individual) + `synthesizer` (master aggregation)
**Endpoints:** `POST /api/reports` + `POST /api/reports/job/{id}`
**System Prompts:** `REPORT_ANALYSIS_SYSTEM` + `JOB_REPORT_SYSTEM`

This stage is **gated behind tester confirmation** from Stage 3. The pipeline:

```
Tester confirms notes
        │
        v
   Agent 3: Report Writer
   (per-session technical report)
        │
        ├── accessibility_score (0-100)
        ├── findings[] with:
        │     ├── WCAG criterion
        │     ├── technical description
        │     ├── "In Plain English" description
        │     ├── severity + confidence
        │     └── evidence + recommendations
        └── sentiment_timeline (emotion arc)
        │
        v
   All testers confirmed?
        │
  ┌─────┴─────┐
  │ No: wait  │ Yes: trigger
  └───────────┘     │
                    v
           Agent 4: Synthesizer
           (master aggregation)
                    │
                    ├── Merge similar findings across testers
                    ├── Build severity consensus
                    ├── Boost confidence from multiple testers
                    ├── tester_frequency per finding
                    └── Both technical + "Plain English" summaries
                    │
                    v
              Final Client Report
              (first draft for review)
```

**Agent 3 (Report Writer)** receives:
- Agent 2's confirmed session notes (the primary input)
- Tester's edits and additions (if any)
- Event summary statistics (counts by type, not raw events)
- Session metadata and task completion status

**Agent 4 (Synthesizer)** receives:
- All individual reports from Agent 3
- Session metadata for each tester
- Groups similar findings, builds consensus on severity
- Tracks `tester_frequency` — how many testers independently found each issue

**Output format:** Both agents produce structured JSON stored in `reports`/`job_reports` tables with parsed findings in `report_insights`/`job_report_findings`.

**Files:**
- `platform/src/app/api/reports/route.ts` (Agent 3)
- `platform/src/app/api/reports/job/[id]/route.ts` (Agent 4)
- `platform/src/lib/ai/prompts.ts` (REPORT_ANALYSIS_SYSTEM, JOB_REPORT_SYSTEM)

---

## Complete Data Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│   Business creates job                                                   │
│         │                                                                │
│         v                                                                │
│   Telegram notifies matched testers ──────────────── Stage 1             │
│         │                                                                │
│   Tester accepts → gets session link                                     │
│         │                                                                │
│         v                                                                │
│   Chrome Extension: briefing overlay → consent → start                   │
│         │                                                                │
│         v                                                                │
│   ┌─────────────────────────────────┐                                    │
│   │   LIVE SESSION                  │                                    │
│   │                                 │                                    │
│   │   3 data streams captured:      │                                    │
│   │   • Browser events (clicks,     │    Agent 1: Chat Guide             │
│   │     scrolls, navigation)        │◄──── real-time AI companion ────── Stage 2 │
│   │   • Facial emotions (webcam)    │    via /api/ai                     │
│   │   • Voice transcripts (mic)     │                                    │
│   │                                 │                                    │
│   └──────────────┬──────────────────┘                                    │
│                  │                                                        │
│                  v                                                        │
│   Session complete → payout record created                               │
│                  │                                                        │
│                  v                                                        │
│   Agent 2: Analyst ──────────────────────────────── Stage 3              │
│   (correlates 3 data streams → element profiles)                         │
│                  │                                                        │
│                  v                                                        │
│   Notes shown in extension overlay                                       │
│   Tester reviews, edits, confirms ✓                                      │
│                  │                                                        │
│                  v                                                        │
│   Agent 3: Report Writer ────────────────────────── Stage 4              │
│   (technical report from confirmed notes)                                │
│                  │                                                        │
│        ┌────────┴────────┐                                               │
│        │ All testers     │                                               │
│        │ confirmed?      │                                               │
│        │  No → wait      │                                               │
│        │  Yes ↓          │                                               │
│        └────────┬────────┘                                               │
│                 v                                                         │
│   Agent 4: Synthesizer (master aggregation)                              │
│                 │                                                         │
│                 v                                                         │
│   Final client report (first draft)                                      │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## SDG Alignment

### SDG 10: Reduced Inequalities
- AI-powered accessibility testing ensures digital products work for neurodivergent users
- Testers ARE the experts — their lived experience drives the findings
- Human-in-the-loop confirmation (Stage 3) ensures tester voices are heard, not just AI analysis

### SDG 8: Decent Work and Economic Growth
- Neurodivergent testers are paid (GBP via Stripe Connect) for their expertise
- AI companion (Stage 2) provides supportive guidance, not surveillance
- The platform creates economic opportunities for an underserved community

---

## FLock Track Requirements

| Requirement | How OpenScouter Satisfies It |
|---|---|
| **FLock API usage** | 4 agents, all via `api.flock.io/v1/chat/completions`, primary/fallback model strategy |
| **Multi-channel** | Telegram (job notifications, tester comms) + Chrome Extension (live testing, notes review) + Web Dashboard (reports, management) |
| **SDG alignment** | SDG 10 (Reduced Inequalities) + SDG 8 (Decent Work) |
| **AI Agent architecture** | 4-agent pipeline: Chat Guide → Analyst → Report Writer → Synthesizer, each with specific role and context-passing |

---

## Technical Summary

| Component | File | Description |
|-----------|------|-------------|
| FLock Provider | `src/lib/ai/provider.ts` | Singleton, OpenAI-compatible, `x-litellm-api-key` auth |
| Agent Runner | `src/lib/ai/agent-runner.ts` | Primary/fallback strategy, 4 agent configs |
| System Prompts | `src/lib/ai/prompts.ts` | Role-specific prompts with JSON output contracts |
| Agent 1 API | `src/app/api/ai/route.ts` | Live chat, keeps last 10 messages |
| Agent 2 API | `src/app/api/sessions/[id]/analyze/route.ts` | 3-stream correlation, element profiles, timeline |
| Notes Review | `src/app/api/sessions/[id]/notes/route.ts` | GET (fetch) + PATCH (confirm/edit) |
| Agent 3 API | `src/app/api/reports/route.ts` | Notes-first report, gated behind confirmation |
| Agent 4 API | `src/app/api/reports/job/[id]/route.ts` | Cross-tester synthesis, gated behind all confirmations |
| Extension UI | `extension/src/modules/notes-review-overlay.js` | Tester-facing review overlay |
| Telegram Bot | `src/lib/telegram/bot.ts` | Job offers, session links, notifications |
