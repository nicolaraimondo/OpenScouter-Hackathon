# External Integrations

**Analysis Date:** 2026-03-06

## APIs & External Services

**AI Providers (Swappable at Runtime):**
- FLock API (Hackathon primary)
  - SDK/Client: OpenAI-compatible REST API
  - Auth: `FLOCK_API_KEY` env var
  - URL: `FLOCK_API_URL` (default: `https://rag-chat-ml-backend-prod.flock.io`)
  - Default model: `kimi-k2.5`
  - Purpose: Live session chat, session analysis (if FLock key set)
  - Implementation: `src/lib/ai/provider.ts` (OpenAICompatibleProvider class)

- Anthropic Claude (Production fallback)
  - SDK/Client: `node` package (not listed in dependencies - direct fetch)
  - Auth: `ANTHROPIC_API_KEY` env var
  - Endpoint: `https://api.anthropic.com/v1/messages`
  - Default model: `claude-sonnet-4-6`
  - Purpose: Session analysis, post-session AI notes
  - Implementation: `src/lib/ai/provider.ts` (AnthropicProvider class)
  - Provider getter: `getAnalysisProvider()`

- OpenAI GPT-4o (Production fallback)
  - SDK/Client: OpenAI-compatible REST API
  - Auth: `OPENAI_API_KEY` env var
  - Endpoint: `https://api.openai.com`
  - Default model: `gpt-4o`
  - Purpose: Live chat with Latch Guide
  - Implementation: `src/lib/ai/provider.ts` (OpenAICompatibleProvider class)
  - Provider getter: `getChatProvider()`

**Provider Selection Logic:**
```
Priority chain (at `src/lib/ai/provider.ts`):
1. If FLOCK_API_KEY set → Use FLock for all tasks (hackathon)
2. Otherwise:
   - Chat → OpenAI GPT-4o
   - Analysis → Anthropic Claude
```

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
  - Schema: `supabase/schema.sql` (16+ tables)
  - Key tables:
    - `profiles` - User accounts (extends `auth.users`)
    - `tester_profiles` - Tester metadata (ND categories, hourly rate, Stripe account)
    - `organizations` - Client organizations
    - `jobs` - Testing jobs
    - `sessions` - Testing sessions (with status, task list)
    - `session_events` - Raw events from extension (click, scroll, keyboard, errors, navigation)
    - `session_notes` - AI-generated and facilitator notes
    - `session_feedback` - Post-session feedback from testers
    - `reports` - Accessibility reports
    - `payouts` - Stripe Connect payouts
    - `job_notifications` - Telegram job offers (status: sent/accepted/declined)
  - RLS: Enabled on all tables (policies control row access by role/user)
  - Realtime: Subscriptions for live updates
  - Migrations: `supabase/migrations/` (incrementally applied)

**Client Initialization:**
- Server: `src/lib/supabase/server.ts` (`createClient()`)
  - Uses `@supabase/ssr` for cookie-based auth
  - Called from Server Components and Route Handlers
- Client (Browser): `src/lib/supabase/client.ts` (`createClient()`)
  - Uses `createBrowserClient` from `@supabase/ssr`
  - Session persistence via browser storage
- Admin (Webhooks/Cron): `src/lib/supabase/admin.ts` (`createAdminClient()`)
  - Uses `SUPABASE_SERVICE_ROLE_KEY` (bypasses RLS)
  - Called from Telegram webhook, Stripe webhook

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
- Used in extension to authenticate `/api/sessions` events
- Bearer token in `Authorization` header
- Validated in `src/app/api/sessions/[id]/complete/route.ts`

**User Roles:**
- Enum: `user_role` (admin, tester, client)
- Stored in `profiles.role` column
- Controls RLS policies and dashboard access

## Monitoring & Observability

**Error Tracking:**
- No explicit Sentry/Rollbar detected
- Console errors logged via `console.error()` in handlers
- Telegram webhook errors logged in `src/app/api/telegram/webhook/route.ts`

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
- Applied via Supabase CLI on deployment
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

**AI Providers:**
- `FLOCK_API_KEY` (optional) - If set, FLock is used for all AI tasks
- `FLOCK_API_URL` (optional) - FLock endpoint (defaults to prod)
- `ANTHROPIC_API_KEY` - Claude API key (used if FLOCK not set)
- `OPENAI_API_KEY` - GPT-4o API key (used if FLOCK not set)

**Telegram:**
- `TELEGRAM_BOT_TOKEN` - Bot token from BotFather

**Application:**
- `NEXT_PUBLIC_APP_URL` - Root URL for links in messages (e.g., `http://localhost:3000` or production URL)

**Secrets location:**
- `.env.local` (not committed, local development only)
- Vercel Environment Variables (production secrets via dashboard)
- GitHub Secrets (not applicable - no CI pipelines in repo)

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

**Outgoing Webhooks:**
- None detected (platform doesn't register webhooks with external services)

**Extension → Platform API:**
- `POST /api/sessions` - Session events from extension (click, scroll, keyboard, errors, nav)
  - Called on every user interaction
  - Extension includes session ID in body, optional Bearer token
  - FK validation ensures session exists (returns 404 if not)

- `POST /api/sessions/[id]/feedback` - Tester post-session feedback
  - Called after session completion
  - Contains accessibility findings and notes

- `POST /api/sessions/[id]/complete` - Mark session complete
  - Extension calls with session ID + token
  - Validates token from `session_tokens` table
  - Triggers payout creation and Telegram notification

## API Routes Summary

**Session Management:**
- `GET /api/sessions/[id]/details` - Fetch session details (user auth required)
- `POST /api/sessions/[id]/complete` - Mark session complete (token validated)
- `POST /api/sessions/[id]/notes` - AI-generated notes (admin only)
- `POST /api/sessions/[id]/analyze` - Trigger session analysis (admin only)
- `POST /api/sessions/[id]/feedback` - Submit post-session feedback
- `POST /api/sessions` - Insert session events (hot path from extension)
- `GET /api/sessions/events` - Stream session events (SSE or polling)

**AI Chat:**
- `POST /api/ai` - Call AI provider (chat completions)

**Telegram Integration:**
- `POST /api/telegram/webhook` - Receive bot updates
- `POST /api/telegram/send-job` - Send job offer (manual trigger)
- `POST /api/telegram/setup` - Set webhook URL (admin setup)
- `GET /api/telegram/check-connection` - Verify bot connection

**Data Capture (Extension):**
- `POST /api/sessions/facial` - Upload facial snapshots
- `POST /api/sessions/voice` - Upload voice segments

**Auth:**
- `POST /api/auth/callback` - Supabase callback after login

---

*Integration audit: 2026-03-06*
