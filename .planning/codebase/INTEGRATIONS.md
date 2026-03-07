# External Integrations

**Analysis Date:** 2026-03-07

## APIs & External Services

**AI Provider — FLock (Sole Provider):**
- Endpoint: `https://api.flock.io/v1/chat/completions`
- Auth: `FLOCK_API_KEY` via `x-litellm-api-key` header
- Protocol: OpenAI Chat Completions API (compatible)
- Implementation: `src/lib/ai/provider.ts` (FlockProvider singleton class)
- All AI calls routed through FLock — no other providers active

**Agent Runner — Primary/Fallback Strategy:**
- Implementation: `src/lib/ai/agent-runner.ts`
- Primary model: `MiniMax/MiniMax M2.1` (230B MoE, 10B activated)
- Fallback model: `kimi-k2-thinking` (Kimi K2 Thinking — reasoning-heavy)
- 4 agents configured:
  - `chatGuide` — Live session companion (Agent 1)
  - `analyst` — Post-session element correlator (Agent 2)
  - `reportWriter` — Individual session report (Agent 3)
  - `synthesizer` — Cross-tester aggregation (Agent 4)
- Tracks `usedFallback: boolean` for observability
- System prompts: `src/lib/ai/prompts.ts`

**OpenClaw Auth (Agent-to-Platform):**
- Implementation: `src/lib/auth/openclaw.ts`
- Function: `validateOpenClawToken()` — validates Bearer token against `OPENCLAW_API_TOKEN`
- Used as fallback auth in: `/api/ai`, `/api/reports`, `/api/reports/job/[id]`
- Purpose: Allows internal API calls (auto-trigger pipeline) without Supabase session

**Telegram Bot API:**
- Service: Telegram Bot API (HTTP-based, no SDK)
- Auth: `TELEGRAM_BOT_TOKEN` env var
- Endpoint: `https://api.telegram.org/bot{TOKEN}/{method}`
- Purpose: Job offers, session links, payment confirmations, conversational responses
- Implementation: `src/lib/telegram/bot.ts`
- Methods used:
  - `sendMessage` - Send messages with inline keyboards
  - `answerCallbackQuery` - Respond to button presses
  - `setWebhook` - Register webhook for incoming updates
- Webhook receiver: `src/app/api/telegram/webhook/route.ts`
- Chat ID linking: Testers link Telegram via `/start {userId}` command

## Data Storage

**Database:**
- Provider: Supabase (PostgreSQL)
  - URL: `NEXT_PUBLIC_SUPABASE_URL` env var
  - Connection: Supabase auto-manages connection pooling
  - Schema: `supabase/schema.sql` (19 tables)
  - Key tables:
    - `profiles` - User accounts (extends `auth.users`)
    - `tester_profiles` - Tester metadata (ND categories, hourly rate, Stripe account, whatsapp_number)
    - `organizations` - Client organizations
    - `jobs` - Testing jobs
    - `sessions` - Testing sessions (with status, notes_confirmed, notes_confirmed_at)
    - `session_events` - Raw events from extension (click, scroll, keyboard, errors, navigation)
    - `session_notes` - AI-generated and tester notes
    - `session_feedback` - Post-session feedback from testers
    - `reports` - Individual session reports (Agent 3)
    - `report_insights` - Parsed findings from individual reports
    - `job_reports` - Master job reports (Agent 4)
    - `job_report_findings` - Aggregated findings across testers
    - `payouts` - Stripe Connect payouts
    - `whatsapp_job_queue` - OpenClaw WhatsApp message queue
  - RLS: Enabled on all tables (policies control row access by role/user)
  - Realtime: Subscriptions for live updates
  - Migrations: `supabase/migrations/` (8 files, March 4-7)

**Client Initialization:**
- Server: `src/lib/supabase/server.ts` (`createClient()`)
  - Uses `@supabase/ssr` for cookie-based auth
  - Called from Server Components and Route Handlers
- Client (Browser): `src/lib/supabase/client.ts` (`createClient()`)
  - Uses `createBrowserClient` from `@supabase/ssr`
  - Session persistence via browser storage
- Admin (Webhooks/Cron): `src/lib/supabase/admin.ts` (`createAdminClient()`)
  - Uses `SUPABASE_SERVICE_ROLE_KEY` (bypasses RLS)
  - Called from Telegram webhook, Stripe webhook, report pipeline
- Middleware: `src/lib/supabase/middleware.ts`
  - Session refresh in Next.js middleware

**File Storage:**
- Facial snapshots: Supabase Storage bucket (references in `facial_snapshots` table)
- Voice segments: Supabase Storage bucket (references in `voice_segments` table)
- Session artifacts: Stored in DB with JSONB `data` column

**Caching:**
- No explicit caching layer detected
- Relies on Next.js built-in ISR/revalidation for static pages

## Authentication & Identity

**Auth Provider:**
- Supabase Auth (built-in PostgreSQL Auth service)
  - Handles: Email/password signup, session tokens, refresh tokens
  - Integration: `@supabase/auth-helpers-nextjs` middleware
  - Middleware location: `src/middleware.ts` → `src/lib/supabase/middleware.ts`
  - Cookie persistence: Auth tokens stored in HTTP-only cookies
  - Session flow:
    1. User signs up/logs in via `(auth)` routes
    2. Supabase Auth creates session + JWT token
    3. Next.js middleware reads token from cookie
    4. Token refreshed automatically on each request
    5. Row Level Security policies check `auth.uid()` for DB access

**Session Tokens (Testing):**
- Separate from auth tokens for tester session management
- Stored in `session_tokens` table (UUID + token string)
- Used in extension to authenticate session API calls
- Bearer token in `Authorization` header
- Validated in `src/app/api/sessions/[id]/complete/route.ts` and `notes/route.ts`

**OpenClaw Agent Auth:**
- Validates `Authorization: Bearer {OPENCLAW_API_TOKEN}` header
- Used when Supabase cookie auth fails (internal API calls)
- Implementation: `src/lib/auth/openclaw.ts`

**User Roles:**
- Enum: `user_role` (admin, tester, client)
- Stored in `profiles.role` column
- Controls RLS policies and dashboard access

## Monitoring & Observability

**Error Tracking:**
- No explicit Sentry/Rollbar detected
- Console errors logged via `console.error()` in handlers
- Telegram webhook errors logged in `src/app/api/telegram/webhook/route.ts`
- Agent runner logs fallback usage: `console.warn()` on primary model failure

**Logs:**
- Console-based (stdout/stderr)
- Vercel captures logs automatically
- Telegram webhook logs session state and errors
- Extension posts events to `/api/sessions` (logged on receipt)

**Analytics:**
- No analytics SDK detected in codebase
- Event tracking via `session_events` table (behavioral data)

## CI/CD & Deployment

**Hosting:**
- Vercel (serverless functions for API routes)
- Auto-deploys on push to `main` (production) or `dev` (preview)
- Platform: `platform/` directory deployed as Next.js app
- Environment:
  - `main` → `openscouter.vercel.app` (production)
  - `dev` → preview URL (staging)

**CI Pipeline:**
- None detected in codebase
- Relies on Vercel's built-in CI: builds on git push

**Database Migrations:**
- Supabase handles schema with `supabase/migrations/` directory
- 8 migrations (March 4-7, 2026)
- Applied via Supabase CLI or SQL editor on deployment
- schema.sql contains cumulative database definition

## Environment Configuration

**Required env vars:**

**Supabase (Database & Auth):**
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL (public)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Anon key (public, scoped by RLS)
- `SUPABASE_SERVICE_ROLE_KEY` - Admin key (secret, only server)

**Stripe (Payouts):**
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Client-side key (public)
- `STRIPE_SECRET_KEY` - Server-side API key (secret)
- `STRIPE_WEBHOOK_SECRET` - Webhook signature verification (secret)

**AI (FLock):**
- `FLOCK_API_KEY` (required) - FLock API key for all AI agent calls
- `FLOCK_API_URL` (optional) - FLock endpoint (default: `https://api.flock.io`)

**OpenClaw:**
- `OPENCLAW_API_TOKEN` - Bearer token for agent-to-platform API auth

**Telegram:**
- `TELEGRAM_BOT_TOKEN` - Bot token from BotFather

**Application:**
- `NEXT_PUBLIC_APP_URL` - Root URL for links in messages (e.g., `http://localhost:3000` or production URL)

**Secrets location:**
- `.env.local` (not committed, local development only)
- Vercel Environment Variables (production secrets via dashboard)

**Example file:**
- `platform/.env.local.example` - Template for required vars

## Webhooks & Callbacks

**Incoming Webhooks:**
- `POST /api/telegram/webhook` - Telegram Bot updates
  - Receives: `callback_query` (button presses), `message` (text)
  - Handles: Job acceptance/decline, Telegram → OpenScouter account linking
  - Uses admin client to update `job_notifications`, `tester_profiles`

- `POST /api/webhooks/stripe/route.ts` - Stripe webhook
  - Listens for: `account.updated`, `transfer.created`, `transfer.paid`
  - Handles: Connect account status, payout processing, payout completion
  - Signature verified with `STRIPE_WEBHOOK_SECRET`

**Extension → Platform API:**
- `POST /api/sessions` - Session events from extension (click, scroll, keyboard, errors, nav)
- `POST /api/sessions/events` - Browser event batch upload
- `POST /api/sessions/facial` - Facial snapshot upload
- `POST /api/sessions/voice` - Voice segment upload
- `POST /api/sessions/[id]/complete` - Mark session complete (token validated)
- `POST /api/sessions/[id]/feedback` - Tester post-session feedback
- `GET /api/sessions/[id]/notes` - Fetch AI-generated notes for review
- `PATCH /api/sessions/[id]/notes` - Confirm/edit notes → triggers report pipeline

## API Routes Summary

**AI Agents:**
- `POST /api/ai` - Agent 1: Chat Guide (User or OpenClaw auth)
- `POST /api/sessions/[id]/analyze` - Agent 2: Session Analyst (Token auth)
- `POST /api/reports` - Agent 3: Report Writer (User or OpenClaw auth)
- `POST /api/reports/job/[id]` - Agent 4: Synthesizer (User or OpenClaw auth)

**Session Management:**
- `POST /api/sessions` - Create session / ingest events
- `GET /api/sessions/[id]/details` - Fetch session details (token auth)
- `POST /api/sessions/[id]/complete` - Mark session complete (token validated)
- `GET /api/sessions/[id]/notes` - Fetch session notes (token auth)
- `PATCH /api/sessions/[id]/notes` - Confirm/edit notes + auto-trigger pipeline (token auth)
- `POST /api/sessions/[id]/feedback` - Submit post-session feedback (token auth)
- `POST /api/sessions/events` - Browser event batch upload
- `POST /api/sessions/facial` - Facial snapshot upload
- `POST /api/sessions/voice` - Voice segment upload

**Jobs:**
- `POST /api/jobs` - Create job (User auth)

**Telegram Integration:**
- `POST /api/telegram/webhook` - Receive bot updates (webhook signature)
- `POST /api/telegram/job-notify` - Match testers + send offers (User auth)
- `POST /api/telegram/send-job` - Send individual job offer (User auth)
- `POST /api/telegram/setup` - Set webhook URL (User auth)
- `GET /api/telegram/check-connection` - Verify bot connection (User auth)

**WhatsApp (OpenClaw):**
- `POST /api/whatsapp/send-job` - Queue job for WhatsApp (OpenClaw auth)
- `POST /api/whatsapp/accept` - Tester accepts (OpenClaw auth)
- `POST /api/whatsapp/decline` - Tester declines (OpenClaw auth)
- `POST /api/whatsapp/mark-sent` - Mark message as sent (OpenClaw auth)
- `GET /api/whatsapp/pending-jobs` - Poll pending queue items (OpenClaw auth)

**Data Capture:**
- `POST /api/sessions/facial` - Upload facial snapshots
- `POST /api/sessions/voice` - Upload voice segments

**Auth:**
- `GET /api/auth/callback` - Supabase callback after login

**Payments:**
- `POST /api/webhooks/stripe` - Stripe webhook handler

**Proxy:**
- `POST /api/proxy` - URL proxy
- `GET /api/proxy/asset` - Asset proxy
- `POST /api/proxy/deepface` - DeepFace API proxy

---

*Integration audit: 2026-03-07*
