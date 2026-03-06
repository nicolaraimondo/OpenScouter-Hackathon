# Architecture

**Analysis Date:** 2026-03-06

## Pattern Overview

**Overall:** B2B Accessibility Testing Platform with Real-time Browser-Based Session Tracking

OpenScouter is a full-stack Next.js application designed to connect accessibility testers (users with neurodivergent experiences) with businesses needing WCAG compliance validation. The system spans three layers:

- **Frontend:** Next.js App Router with SSR/SSG marketing pages + authenticated dashboard
- **Backend:** Next.js API routes with role-based access control (RLS) and webhook handling
- **Extension:** Chrome Manifest v3 extension for real-time browser interaction tracking
- **Database:** Supabase PostgreSQL with RLS policies and Realtime subscriptions

**Key Characteristics:**
- **AI-agnostic provider abstraction:** Swappable providers (FLock for hackathon, Claude/GPT-4o for production)
- **Session token-based extension auth:** 24-hour hex tokens issued per session, threaded through extension lifecycle
- **Real-time event streaming:** Extension batches user interactions (clicks, scroll, errors, keyboard, navigation) to API endpoints
- **Role-based isolation:** Admin, Client (organization), and Tester roles with strict RLS
- **Stateless API design:** All validation (user auth, session tokens) per-request; no session state in API layer

---

## Layers

**Marketing & Public Layer:**
- Purpose: Landing pages, SEO, conversion funnels
- Location: `platform/src/app/` (root routes like `/`, `/for-testers`, `/research`)
- Contains: SSG pages, hero sections, testimonials, platform overview
- Depends on: None (static content + Supabase for non-auth queries)
- Used by: Anonymous visitors

**Authentication Layer:**
- Purpose: User registration, login, password reset, email verification, Telegram linking
- Location: `platform/src/app/(auth)/`
- Contains: Auth forms, Supabase Auth client integration, JWT cookie management
- Depends on: `lib/supabase/client`, `lib/supabase/server`
- Used by: All authenticated routes via middleware

**Dashboard Layer (Authenticated):**
- Purpose: Role-specific dashboards for testers and clients
- Location: `platform/src/app/(dashboard)/`
- Contains: Tests page, jobs page, sessions page, admin panel, reports, settings
- Depends on: Supabase auth, RLS policies, Stripe (for testers)
- Used by: Authenticated users with role validation

**API Layer:**
- Purpose: RESTful backend for extension, clients, webhooks
- Location: `platform/src/app/api/`
- Contains: Session management, event ingestion, Telegram webhooks, Stripe webhooks, AI analysis
- Depends on: `lib/supabase/server`, `lib/telegram/bot`, `lib/ai/provider`
- Used by: Extension, frontend, external webhooks

**Library/Abstraction Layer:**
- Purpose: Shared utilities and integrations
- Location: `platform/src/lib/`
- Contains: Supabase clients, AI providers, Telegram bot, Stripe client, utilities
- Depends on: External SDKs (Supabase, Stripe, Anthropic, OpenAI, FLock)
- Used by: API routes, pages, components

**UI Component Layer:**
- Purpose: Reusable React components
- Location: `platform/src/components/`
- Contains: UI primitives (button, card, badge), layout (sidebar, topbar), feature components
- Depends on: Tailwind CSS, Lucide icons, utility functions
- Used by: All pages and layouts

**Extension Layer:**
- Purpose: In-page interaction tracking during accessibility testing
- Location: `extension/`
- Contains: Content script (interaction detection), background worker (state + API relay), offscreen document (audio)
- Depends on: Background worker messaging, session token validation
- Used by: Testers during active sessions

---

## Data Flow

**Session Initialization Flow (Tester receives job via Telegram):**

1. Client publishes a job → `/api/jobs` (POST) creates job record
2. Client triggers job notification → `/api/telegram/job-notify` (POST) with `job_id`
3. Endpoint queries testers by `nd_categories` overlap
4. For each matching tester:
   - Creates `sessions` record (status: 'scheduled')
   - Generates 24h session token → `session_tokens` table
   - Calls `sendJobOffer()` to send Telegram message with link: `openscouter.com/go/{sessionId}?token={token}`
5. Tester clicks link → `/go/[sessionId]` validates token & redirects to target URL with params: `target_url?_os_session={id}&_os_token={token}`

**Live Session Flow (Extension tracking):**

1. Extension detects `_os_session` and `_os_token` params on page load
2. Extension injects content script and sends `SESSION_START` message with briefing overlay
3. User interacts with page → content script fires events:
   - `click`, `scroll`, `navigation`, `input`, `error`, `keyboard`, `cursor_move`, `rage_click`, `hover`, `flag`
4. Background worker batches events (5s minimum interval)
5. Events → `/api/sessions` (POST) with `session_id`, `event_type`, timestamp, selector, page URL
6. API validates via FK constraint (`session_id` must exist)
7. Events stored in `session_events` table in real-time

**Session Completion Flow:**

1. Tester clicks "End Session" → Extension calls `/api/sessions/[id]/complete` (POST)
2. Body: `{ duration_seconds: number, token: string }`
3. API validates token against `session_tokens` table:
   - Token must exist and match session_id
   - Token must not be expired
4. Updates session: `status='completed'`, `ended_at=now()`, `duration_seconds`
5. Creates payout record if job has `pay_per_session`:
   - `payouts` table: `status='pending'`, currency='GBP'
6. Returns success with payout amount

**AI Analysis Flow (Post-session):**

1. Client or admin views session → triggers `/api/sessions/[id]/analyze` (GET)
2. Endpoint fetches all `session_events`, `session_tasks`, `session_notes`
3. Constructs prompt with event timeline and task descriptions
4. Calls `getAnalysisProvider()` (FLock or Claude depending on env)
5. AI generates structured analysis (WCAG violations, severity, recommendations)
6. Returns findings as JSON (not persisted in this flow)

**Telegram Webhook Flow (Bot receives tester input):**

1. Telegram sends webhook → `/api/telegram/webhook` (POST)
2. Endpoint validates signature from `TELEGRAM_BOT_TOKEN`
3. Parses message type:
   - `/start` → Initiates tester profile linking
   - Job offer response → Marks tester as "accepted" or "declined"
   - Free text → Could trigger AI guide (future enhancement)
4. Updates `tester_profiles.telegram_chat_id` and `job_notifications` status
5. Returns 200 OK to Telegram to acknowledge receipt

**State Management:**

- **Authentication:** Supabase JWT in httpOnly cookie (managed by `@supabase/ssr`)
- **Session state (extension):** `chrome.storage.session` (MV3 persistent storage)
- **User UI state:** React `useState` hooks + localStorage (test page filters)
- **Real-time updates:** Supabase Realtime subscriptions (not implemented yet; foundational)

---

## Key Abstractions

**AIProvider Interface:**
- Purpose: Swappable AI model backends
- Examples: `platform/src/lib/ai/provider.ts` implements `OpenAICompatibleProvider`, `AnthropicProvider`
- Pattern: Factory with lazy singletons
- Usage: `getProvider()` (default), `getChatProvider()` (live chat), `getAnalysisProvider()` (post-analysis)
- Priority: FLock (hackathon, if `FLOCK_API_KEY` set) → Anthropic/OpenAI (production)

**Supabase Client Abstraction:**
- Purpose: Separate browser and server clients for SSR/CSR boundary
- Examples: `platform/src/lib/supabase/client.ts` (browser), `platform/src/lib/supabase/server.ts` (server)
- Pattern: Factory functions returning configured `SupabaseClient` instances
- Usage: Server routes use `createClient()` from `server.ts`; client components use `createClient()` from `client.ts`

**Session Token Validation:**
- Purpose: Stateless auth for extension (no user signup required for testers)
- Examples: `platform/src/app/api/sessions/[id]/complete/route.ts`, `platform/src/app/go/[sessionId]/page.tsx`
- Pattern: Query `session_tokens` table, check `token`, `session_id`, and `expires_at`
- Lifecycle: Token generated in `/api/telegram/job-notify`, embedded in Telegram link, validated on `/go/` page and completion endpoint

**Row-Level Security (RLS):**
- Purpose: Database-level access control
- Examples: `supabase/schema.sql` defines policies on `profiles`, `tester_profiles`, `sessions`, `jobs`
- Pattern: Each table has `enable row level security` + policies using `auth.uid()` and role checks
- Usage: No need for app-level permission checks; Supabase rejects unauthorized queries

**Component Organization (UI Layer):**
- Purpose: Modular React components
- Examples: `platform/src/components/session/`, `components/dashboard/`, `components/layout/`
- Pattern: Feature-based (session, dashboard, layout) + shared primitives in `ui/`
- Reusable primitives: Button, Card, Badge, Input, Select, Avatar (all TailwindCSS + Radix UI patterns)

---

## Entry Points

**Marketing Site Entry:**
- Location: `platform/src/app/layout.tsx` (root layout)
- Triggers: User lands on `openscouter.com/`
- Responsibilities: Renders root `<html>`, includes fonts (Outfit, JetBrains Mono, Atkinson Hyperlegible), skip-to-content a11y link, global styles

**Authentication Entry:**
- Location: `platform/src/app/(auth)/login/page.tsx` (and register, forgot-password)
- Triggers: User navigates to `/login`
- Responsibilities: Renders login form, calls Supabase Auth, sets JWT cookie, redirects to `/dashboard` on success

**Dashboard Entry:**
- Location: `platform/src/app/(dashboard)/dashboard/page.tsx` (or `/tests`, `/jobs`, `/earnings`)
- Triggers: Authenticated user navigates to `/` (root redirects to appropriate dashboard)
- Responsibilities: Renders role-based dashboard (tester: jobs available; client: tests and reports; admin: all resources)
- Middleware protection: `platform/src/middleware.ts` validates Supabase JWT, refresh token if needed, redirect to `/login` if missing

**Session Redirect Entry:**
- Location: `platform/src/app/go/[sessionId]/page.tsx`
- Triggers: Tester clicks link from Telegram: `openscouter.com/go/{sessionId}?token={token}`
- Responsibilities:
  - Validates session token
  - Fetches target URL from session or parent job
  - Redirects to `target_url?_os_session={sessionId}&_os_token={token}`
  - Extension intercepts params and shows briefing overlay

**API Entry Points (by category):**

- **Session Management:**
  - `POST /api/sessions` — Ingest live events from extension
  - `POST /api/sessions/[id]/complete` — Mark session complete, create payout
  - `GET /api/sessions/[id]/details` — Fetch session briefing for extension
  - `GET /api/sessions/[id]/analyze` — Run AI analysis on session

- **Job Management:**
  - `POST /api/jobs` — Create new job (client)
  - `POST /api/telegram/job-notify` — Notify testers, create sessions, send Telegram messages

- **Telegram Integration:**
  - `POST /api/telegram/webhook` — Receive webhook from Telegram Bot API
  - `POST /api/telegram/send-job` — Send job offer to tester
  - `POST /api/telegram/check-connection` — Verify tester's Telegram connection

- **AI Analysis:**
  - `POST /api/ai` — Generic AI endpoint (not currently used; future feature)

- **Reports & Insights:**
  - `GET /api/reports` — Fetch all reports for organization
  - `GET /api/reports/job/[id]` — Fetch aggregated report for job

- **Webhooks:**
  - `POST /api/webhooks/stripe` — Stripe event handler (payout updates, disputes)

**Extension Entry:**
- Location: `extension/src/background.js` (service worker)
- Triggers: Extension installed or page tab opens during active session
- Responsibilities:
  - Manages session state (`chrome.storage.session`)
  - Injects content script when `_os_session` params detected
  - Relays batched events to `/api/sessions`
  - Manages offscreen document for audio recording

---

## Error Handling

**Strategy:** Per-endpoint validation with structured error responses. Database constraints (FK, RLS) as last line of defense.

**Patterns:**

1. **Invalid Input:**
   - Check required fields → return 400 with error message
   - Example: `POST /api/sessions` requires `session_id` and `event_type`

2. **Authentication Failure:**
   - Check `auth.uid()` or session token → return 401 "Unauthorized"
   - Example: `/api/telegram/job-notify` requires authenticated user

3. **Authorization Failure:**
   - RLS policy violation or missing org membership → return 403 "Forbidden"
   - Database returns error with code `PGRST116` (row not found after RLS) → return 404

4. **Token Expiry:**
   - Compare `expires_at` to current time → return 401 "Token expired"
   - Example: Session token validation in `/api/sessions/[id]/complete`

5. **Database Constraints:**
   - FK violation (session_id doesn't exist) → error code `23503` → return 404
   - Unique constraint violation (duplicate job_notification) → handled gracefully

6. **External API Failures:**
   - Telegram API → try/catch, log error, return failure status in response
   - AI provider → if FLock fails, no fallback (would need explicit error handling in future)
   - Stripe webhook → verify signature; reject if invalid

**Example (from `POST /api/sessions/[id]/complete`):**
```typescript
if (!token) {
  return NextResponse.json({ error: "Token required" }, { status: 401 });
}

const { data: tokenRow, error: tokenError } = await supabase
  .from("session_tokens")
  .select("...")
  .eq("token", token)
  .single();

if (tokenError || !tokenRow) {
  return NextResponse.json({ error: "Invalid token" }, { status: 401 });
}

if (new Date(tokenRow.expires_at) < new Date()) {
  return NextResponse.json({ error: "Token expired" }, { status: 401 });
}
```

---

## Cross-Cutting Concerns

**Logging:**
- Approach: console.log/console.error (no structured logging library)
- Usage: Browser: extension background script logs to DevTools; Server: logs visible in Vercel dashboard
- Gaps: No centralized log aggregation; error tracking missing (opportunity for Sentry/DataDog)

**Validation:**
- Input validation: Per-endpoint checks for required fields
- Type validation: TypeScript interfaces (`database.ts`) for compile-time checks
- Database validation: RLS policies + constraints (FK, unique, check)
- Gaps: No request schema validation library (zod/yup); manual checks per field

**Authentication:**
- Supabase JWT in httpOnly cookie (httpOnly prevents XSS access)
- Session tokens (24h hex) for extension (no cookie support in extension)
- Telegram webhook signature validation (SHA256 hash of bot token)
- Per-endpoint `auth.getUser()` checks in API routes

**Authorization:**
- Role-based (admin, tester, client) via `profiles.role` enum
- RLS policies on all sensitive tables (profiles, tester_profiles, sessions, jobs)
- Org membership checks (`org_members` table) for client-scoped resources
- No fine-grained permission system (e.g., "can edit test X" is binary: member or not)

**Rate Limiting:**
- Approach: Not implemented (Vercel provides basic DDoS protection)
- Gaps: No per-user rate limiting; could add if needed for hackathon scaling

**CORS:**
- Approach: Next.js handles CORS for API routes automatically
- Extension doesn't use CORS (uses fetch with credentials); requests go to same origin

---

*Architecture analysis: 2026-03-06*
