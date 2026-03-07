# OpenScouter Integrations

**Last Updated:** March 7, 2026

This document covers all external service integrations, including the OpenClaw integration attempt and the decision to go direct to FLock API.

---

## OpenClaw Integration

### What Was Attempted

OpenClaw was the **designated middleware** for the UK AI Agent Hack Ep4. The plan was to use OpenClaw as the orchestration layer between the platform and AI models, with Composio MCP tools for database access.

**Built:**
- **WhatsApp agent system** with 5 API routes for async job delivery
  - `POST /api/whatsapp/send-job` — Queue a job for WhatsApp delivery
  - `POST /api/whatsapp/accept` — Tester accepts job via WhatsApp
  - `POST /api/whatsapp/decline` — Tester declines job
  - `POST /api/whatsapp/mark-sent` — Mark message as delivered
  - `GET /api/whatsapp/pending-jobs` — Poll pending queue items
- **Job queue table** (`whatsapp_job_queue`) with status lifecycle: pending → sent → accepted/declined/expired
- **Bearer token auth module** for agent-to-platform API calls
- **Composio integration** — OpenClaw agent polls Supabase via MCP tools

### What Failed

OpenClaw's **LLM routing layer** experienced persistent issues:
- **Server errors** when routing AI requests through the proxy
- **LLM timeout errors** — requests timed out before models could respond
- Multiple models tried through OpenClaw's marketplace — all hit the same timeout bottleneck
- The issue was the **proxy/routing layer**, not the underlying models themselves

### What Remains in the Codebase

| Component | File | Status |
|-----------|------|--------|
| Bearer token auth | `platform/src/lib/auth/openclaw.ts` | **Active** — validates `OPENCLAW_API_TOKEN` |
| WhatsApp routes | `platform/src/app/api/whatsapp/*` (5 routes) | Built, pending OpenClaw fix |
| Job queue migration | `supabase/migrations/20260306_whatsapp_job_queue.sql` | Applied to production |
| Queue table | `whatsapp_job_queue` in schema | Active in database |
| Tester WhatsApp field | `tester_profiles.whatsapp_number` | Active column |

**Auth usage:** `validateOpenClawToken()` is used as fallback auth in:
- `/api/ai` (Agent 1 — live chat)
- `/api/reports` (Agent 3 — report generation)
- `/api/reports/job/[id]` (Agent 4 — master aggregation)
- `/api/sessions/[id]/notes` (auto-trigger pipeline uses OpenClaw token)

### The Decision

**Bypassed OpenClaw's LLM layer → connected directly to FLock API.**
- Same models, same API contract, no middleware timeout
- OpenClaw Bearer token auth **retained** for internal API route protection
- WhatsApp routes **retained** — ready to reconnect when OpenClaw stabilises

---

## FLock API

### Configuration

| Parameter | Value |
|-----------|-------|
| **Endpoint** | `https://api.flock.io/v1/chat/completions` |
| **Auth** | `x-litellm-api-key` header |
| **Primary Model** | `MiniMax/MiniMax M2.1` (230B MoE, 10B activated) |
| **Fallback Model** | `kimi-k2-thinking` (Kimi K2 Thinking) |
| **Protocol** | OpenAI Chat Completions API (compatible) |

### Model Strategy

Every agent uses a **primary/fallback pattern** implemented in `agent-runner.ts`:

1. Try primary model (MiniMax M2.1 — agentic optimised, low latency, ~$0.30/$1.20 per M tokens)
2. If it fails, automatically retry with fallback (Kimi K2 Thinking — reasoning-heavy)
3. Track `usedFallback: boolean` for observability

### Model Exploration Journey

| Step | Model | Outcome |
|------|-------|---------|
| 1 | Gemini 3 Flash Preview | FLock recommended; later confirmed platform issues |
| 2 | Various marketplace models | Tested through OpenClaw — all timed out |
| 3 | Direct FLock API | Bypassed OpenClaw, models worked immediately |
| 4 | **MiniMax M2.1** | Selected as primary — agentic optimised |
| 5 | **Kimi K2 Thinking** | Selected as fallback — reasoning-heavy |

### Files

| File | Purpose |
|------|---------|
| `platform/src/lib/ai/provider.ts` | FLock singleton (OpenAI-compatible interface) |
| `platform/src/lib/ai/agent-runner.ts` | Primary/fallback strategy, 4 agent configs |
| `platform/src/lib/ai/prompts.ts` | System prompts for all 4 agents |

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `FLOCK_API_KEY` | Yes | API key for FLock |
| `FLOCK_API_URL` | No | Endpoint URL (default: `https://api.flock.io`) |

---

## Telegram Bot

### Setup

1. Create bot via [@BotFather](https://t.me/BotFather) on Telegram
2. Set `TELEGRAM_BOT_TOKEN` in environment
3. Register webhook via `POST /api/telegram/setup`
4. Testers link their Telegram by sending `/start` to the bot

### Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/telegram/webhook` | POST | Incoming bot updates (inline keyboard callbacks) |
| `/api/telegram/job-notify` | POST | Match testers by ND profile → create sessions → send offers |
| `/api/telegram/send-job` | POST | Send individual job offer with inline keyboard |
| `/api/telegram/setup` | POST | Register webhook URL with Telegram |
| `/api/telegram/check-connection` | GET | Verify bot token and connectivity |

### Flow

```
Business creates job
       ↓
POST /api/telegram/job-notify
       ↓
Match testers by nd_categories
       ↓
For each matched tester:
  • Create session (status: scheduled)
  • Generate session_token (24h TTL)
  • Send Telegram message with:
    - Job title, description, pay rate
    - Inline keyboard: [Accept] [Decline]
       ↓
Tester taps Accept
       ↓
POST /api/telegram/webhook (callback_query)
       ↓
Update session status → send session link with token
```

### Files

- Bot wrapper: `platform/src/lib/telegram/bot.ts`
- Webhook handler: `platform/src/app/api/telegram/webhook/route.ts`
- Job notify: `platform/src/app/api/telegram/job-notify/route.ts`

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from @BotFather |

---

## Supabase

### Client Types

| Client | File | Use Case |
|--------|------|----------|
| Browser | `src/lib/supabase/client.ts` | Client-side React components (SSR-compatible) |
| Server | `src/lib/supabase/server.ts` | API Route Handlers (cookie-based auth) |
| Admin | `src/lib/supabase/admin.ts` | Service role operations (bypasses RLS) |
| Middleware | `src/lib/supabase/middleware.ts` | Session refresh in Next.js middleware |

### Auth

- JWT stored in httpOnly cookies (managed by Supabase Auth)
- Session token system for Chrome extension (24h TTL, stored in `session_tokens` table)
- Row-Level Security (RLS) on all tables — users only see their own data

### Schema

19 tables with RLS policies. See `supabase/schema.sql` for full schema and [`docs/CODEMAP.md`](CODEMAP.md) for table summary.

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key (public, RLS-protected) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Service role key (admin access, server-only) |

---

## Stripe Connect

### Purpose

Tester payouts in GBP via Stripe Connect. Each tester has a Connect account for receiving payments.

### Flow

```
Session completed
       ↓
Create payout record (status: pending)
       ↓
Stripe Connect transfer to tester's account
       ↓
Webhook confirms → update payout status
```

### Files

| File | Purpose |
|------|---------|
| `platform/src/lib/stripe/client.ts` | Stripe Connect client initialisation |
| `platform/src/app/api/webhooks/stripe/route.ts` | Stripe webhook handler (signature verification) |

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Yes | Publishable key (client-side) |
| `STRIPE_SECRET_KEY` | Yes | Secret key (server-only) |
| `STRIPE_WEBHOOK_SECRET` | Yes | Webhook signing secret |
