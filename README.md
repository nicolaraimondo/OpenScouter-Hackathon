# OpenScouter

**AI-powered accessibility testing by neurodivergent experts.**

Connecting businesses with the testers who understand barriers firsthand — powered by a 4-agent AI pipeline via [FLock.io](https://flock.io).

![Next.js 14](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)
![FLock AI](https://img.shields.io/badge/FLock-MiniMax_M2.1-purple)
![Stripe Connect](https://img.shields.io/badge/Stripe-Connect-635BFF?logo=stripe)
![Telegram Bot](https://img.shields.io/badge/Telegram-Bot_API-26A5E4?logo=telegram)
![Chrome Extension](https://img.shields.io/badge/Chrome-Manifest_v3-4285F4?logo=googlechrome)

> **UK AI Agent Hack Ep4 x OpenClaw** | March 1-7, 2026 | Imperial College London | FLock Track

---

## The Problem

- **97% of the top 1 million websites** have WCAG accessibility failures
- Automated tools catch only **~30%** of real accessibility issues — the rest require human judgement
- **1.3 billion people** live with disabilities globally, yet digital products routinely exclude them
- Neurodivergent users face unique digital barriers that no automated scanner can detect
- These same users are **chronically underemployed** — their expertise as testers is untapped

## The Solution

OpenScouter is a **B2B accessibility testing platform** that pairs neurodivergent testers with businesses needing real accessibility insights. During managed testing sessions, a Chrome extension captures three data streams (browser interactions, facial expressions, voice), while a 4-agent AI pipeline powered by FLock analyses everything and generates comprehensive WCAG-referenced accessibility reports.

The testers **are** the experts. The AI assists — it never overrides.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        OPENSCOUTER TESTER JOURNEY                        │
│                                                                          │
│  Stage 1           Stage 2           Stage 3            Stage 4          │
│  ────────          ────────          ────────           ────────         │
│  Job Notify    →   AI Companion  →   Tester Review  →   Report Pipeline │
│  (Telegram)        (Agent 1)         (Agent 2 + UI)     (Agent 3 + 4)   │
│                                                                          │
│  Tester gets       AI guides         AI generates        Technical report│
│  job offer via     tester during     non-technical       generated after │
│  Telegram with     live session      notes; tester       tester confirms;│
│  accept/decline    with real-time    reviews, edits,     master agent    │
│  buttons           guidance          and confirms        aggregates all  │
└──────────────────────────────────────────────────────────────────────────┘
```

**Full architecture document:** [`docs/flock-multi-agent-architecture.md`](docs/flock-multi-agent-architecture.md)

---

## The 4-Agent AI Pipeline

All agents use **FLock API** (`api.flock.io`) with a primary/fallback model strategy:

| # | Agent | Role | Input | Output |
|---|-------|------|-------|--------|
| 1 | **Chat Guide** | Live session companion | Task list, webcam emotions, voice transcripts, clicks | Real-time accessibility guidance + session notes |
| 2 | **Analyst** | Post-session correlator | 3 data streams (events, facial, voice) | Non-technical accessibility notes for tester review |
| 3 | **Report Writer** | Technical report generator | Confirmed tester notes + event summary | Scored findings with WCAG references |
| 4 | **Synthesizer** | Cross-tester aggregator | All individual reports for a job | Master job report with consensus severity |

**Primary model:** MiniMax M2.1 (230B MoE, 10B activated — optimised for agentic workflows)
**Fallback model:** Kimi K2 Thinking (reasoning-heavy backup)

Both served through FLock's unified API. If primary fails, fallback activates automatically. `usedFallback: boolean` tracked for observability.

---

## OpenClaw Integration

OpenClaw was the **designated middleware** for the hackathon. Here's what happened:

### What We Built
- **WhatsApp agent system** with 5 API routes (`/api/whatsapp/send-job`, `accept`, `decline`, `mark-sent`, `pending-jobs`)
- **Job queue table** (`whatsapp_job_queue`) for async message delivery via Composio's Supabase MCP tools
- **Bearer token auth** module (`src/lib/auth/openclaw.ts`) for agent-to-platform API calls

### What Went Wrong
- OpenClaw's **LLM routing layer** experienced persistent server errors and timeout failures
- Multiple models tried through OpenClaw's marketplace — all hit the same timeout bottleneck
- The issue was the **proxy layer**, not the underlying models

### The Pivot
- **Bypassed** OpenClaw's LLM layer — connected directly to FLock API
- Same models, same API contract, no middleware timeout
- **Kept OpenClaw auth** — Bearer token validation still protects all AI-facing API routes
- **Kept WhatsApp routes** — ready to reconnect when OpenClaw stabilises

**Evidence in codebase:**
- Auth: [`platform/src/lib/auth/openclaw.ts`](platform/src/lib/auth/openclaw.ts)
- Routes: [`platform/src/app/api/whatsapp/`](platform/src/app/api/whatsapp/) (5 endpoints)
- Migration: [`supabase/migrations/20260306_whatsapp_job_queue.sql`](supabase/migrations/20260306_whatsapp_job_queue.sql)

---

## Model Exploration Journey

| Step | Model | Outcome |
|------|-------|---------|
| 1 | Gemini 3 Flash Preview | FLock recommended; later confirmed platform issues |
| 2 | Various FLock marketplace models | Tested through OpenClaw — all timed out |
| 3 | Direct FLock API testing | Bypassed OpenClaw, models worked immediately |
| 4 | **MiniMax M2.1** (primary) | 230B MoE, agentic optimised, $0.30/$1.20 per M tokens |
| 5 | **Kimi K2 Thinking** (fallback) | Reasoning-heavy, activates on primary failure |

The primary/fallback strategy is implemented in [`agent-runner.ts`](platform/src/lib/ai/agent-runner.ts) — a thin wrapper that tries MiniMax M2.1 first, falls back to Kimi K2 Thinking on failure, and tracks which model was used.

---

## Human-in-the-Loop

The report pipeline is **gated behind tester confirmation**:

```
Session complete
     │
     v
Agent 2 analyses session → generates non-technical notes
     │
     v
Tester reviews notes in Chrome extension overlay
  • Tap-to-edit any note inline
  • Add new observations ("Something else I noticed")
  • Confirm ("Looks good!") or skip
     │
     v
notes_confirmed = true → triggers Agent 3 (individual report)
     │
     v
All testers confirmed? → triggers Agent 4 (master aggregation)
```

No technical report generates until the tester signs off. This ensures **tester voices are heard**, not just AI analysis.

---

## SDG Alignment

### SDG 10: Reduced Inequalities
- AI-powered accessibility testing ensures digital products work for neurodivergent users
- Testers ARE the experts — their lived experience drives the findings
- Human-in-the-loop confirmation ensures AI doesn't override tester perspective

### SDG 8: Decent Work and Economic Growth
- Neurodivergent testers are **paid** for their expertise (GBP via Stripe Connect)
- AI companion provides supportive guidance, not surveillance
- The platform creates economic opportunities for an underserved community

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 14 App Router, React 18, Tailwind CSS |
| **Backend** | Next.js API Routes, TypeScript |
| **Database** | Supabase PostgreSQL + RLS (16 tables, 8 migrations) |
| **Auth** | Supabase JWT + session tokens (24h TTL) |
| **AI** | FLock API — MiniMax M2.1 / Kimi K2 Thinking |
| **Payments** | Stripe Connect (tester payouts, GBP) |
| **Messaging** | Telegram Bot API (job notifications) |
| **Extension** | Chrome Manifest v3 (interaction tracking, webcam, mic) |
| **Hosting** | Vercel (auto-deploy from main) |

---

## Multi-Channel Delivery

| Channel | Purpose | Status |
|---------|---------|--------|
| **Telegram** | Job offers with accept/decline buttons, tester notifications | Active |
| **Chrome Extension** | Live testing UI, data capture, notes review overlay | Active |
| **Web Dashboard** | Job management, reports, earnings, admin panel | Active |
| **WhatsApp** | Job delivery via OpenClaw + Composio (queue-based) | Built, pending OpenClaw fix |

---

## Quick Start

```bash
# Clone
git clone <repo-url> && cd OpenScouter

# Platform
cd platform
cp .env.local.example .env.local  # Fill in your keys
npm install && npm run dev

# Extension (separate terminal)
cd extension
npm install && npm run build
# Load extension/manifest.json in chrome://extensions (Developer mode)
```

See [QUICKSTART.md](QUICKSTART.md) for detailed setup including Supabase, Stripe, and Telegram configuration.

---

## Project Structure

```
OpenScouter/
├── platform/                  # Next.js 14 web application
│   ├── src/app/api/           # 25+ API routes (AI, sessions, reports, telegram, whatsapp)
│   ├── src/lib/ai/            # FLock provider, agent runner, 4 system prompts
│   ├── src/lib/auth/          # OpenClaw Bearer token validation
│   ├── src/lib/supabase/      # 4 client types (browser, server, admin, middleware)
│   ├── src/lib/telegram/      # Telegram Bot API wrapper
│   ├── src/components/        # React components (UI, layout, marketing, dashboard)
│   └── docs/                  # API.md, SECURITY.md
├── extension/                 # Chrome Extension (Manifest v3)
│   ├── src/modules/           # 13 feature modules (tracking, capture, overlays)
│   └── manifest.json
├── supabase/                  # Schema (16 tables) + 8 migrations
├── docs/                      # Architecture documentation
│   ├── flock-multi-agent-architecture.md
│   ├── CODEMAP.md
│   └── INTEGRATIONS.md
├── QUICKSTART.md              # Setup guide
├── CHANGELOG.md               # Version history
└── DOCUMENTATION.md           # Documentation index
```

See [docs/CODEMAP.md](docs/CODEMAP.md) for the full annotated directory tree and API route map.

---

## FLock Track Requirements

| Requirement | How OpenScouter Satisfies It |
|---|---|
| **FLock API usage** | 4 agents, all via `api.flock.io/v1/chat/completions`, primary/fallback model strategy |
| **Multi-channel** | Telegram + Chrome Extension + Web Dashboard + WhatsApp (OpenClaw) |
| **SDG alignment** | SDG 10 (Reduced Inequalities) + SDG 8 (Decent Work) |
| **AI Agent architecture** | 4-agent pipeline: Chat Guide → Analyst → Report Writer → Synthesizer |

---

## Hackathon

**UK AI Agent Hack Ep4 x OpenClaw**
March 1-7, 2026 | Imperial College London
FLock Track

---

## Documentation

- [Architecture](docs/flock-multi-agent-architecture.md) — 4-agent pipeline, data flows, model strategy
- [Codemap](docs/CODEMAP.md) — Directory tree, API routes, extension modules
- [Integrations](docs/INTEGRATIONS.md) — OpenClaw, FLock, Telegram, Supabase, Stripe
- [API Reference](platform/docs/API.md) — All endpoints with auth requirements
- [Security](platform/docs/SECURITY.md) — Auth layers, RLS, OWASP coverage
- [Changelog](CHANGELOG.md) — Complete development timeline
- [Quick Start](QUICKSTART.md) — Setup in 15 minutes

---

## License

See [LICENSE](LICENSE) for details.
