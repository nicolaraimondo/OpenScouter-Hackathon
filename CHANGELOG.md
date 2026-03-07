# OpenScouter Changelog

## [v0.3.0 - March 6-7, 2026]

### FLock Multi-Agent Architecture

#### AI Provider — Direct FLock Integration
**Files:** `platform/src/lib/ai/provider.ts`, `platform/src/lib/ai/agent-runner.ts`

- Replaced swappable provider abstraction with FLock-only singleton provider
- All AI calls go direct to `api.flock.io/v1/chat/completions`
- Auth via `x-litellm-api-key` header (OpenAI-compatible)
- Default model: MiniMax/MiniMax M2.1 (230B MoE, 10B activated)

**Context:** OpenClaw's LLM layer experienced server errors and timeouts when routing AI requests. After trying multiple models through OpenClaw, the decision was made to bypass the LLM routing layer and connect directly to FLock API. OpenClaw Bearer token auth is still used for internal API calls.

#### Agent Runner with Primary/Fallback Strategy
**File:** `platform/src/lib/ai/agent-runner.ts`

- New `runAgent()` function with primary/fallback model pattern
- Primary: MiniMax/MiniMax M2.1 (agentic/coding optimised, low latency, ~$0.30/$1.20 per M tokens)
- Fallback: Kimi K2 Thinking (reasoning-heavy backup)
- 4 agents configured: chatGuide, analyst, reportWriter, synthesizer
- Tracks `usedFallback: boolean` for observability
- Both models served through FLock's unified API — no provider switching needed

#### 4-Agent System Prompts
**File:** `platform/src/lib/ai/prompts.ts`

- Agent 1 (`LATCH_GUIDE_SYSTEM`): Live session accessibility companion
- Agent 2 (`SESSION_NOTE_SYSTEM`): Post-session element correlation and note generation
- Agent 3 (`REPORT_ANALYSIS_SYSTEM`): Technical report from confirmed tester notes
- Agent 4 (`JOB_REPORT_SYSTEM`): Cross-tester synthesis and master aggregation
- All prompts output structured JSON for downstream parsing
- "In Plain English" fields for non-technical stakeholders

#### Model Exploration Journey

1. Started with Gemini 3 Flash Preview (FLock recommended)
2. FLock team confirmed Gemini had issues on their platform
3. Tried various models through FLock marketplace
4. Settled on MiniMax M2.1 as primary (agentic optimised)
5. Kimi K2 Thinking as reasoning-heavy fallback

### Report Pipeline Gating (Human-in-the-Loop)

#### Notes Confirmation Gate
**Files:**
- `platform/src/app/api/sessions/[id]/notes/route.ts`
- `platform/src/app/api/reports/route.ts`
- `platform/src/app/api/reports/job/[id]/route.ts`
- `supabase/migrations/20260307_notes_confirmed.sql`

- Added `notes_confirmed` boolean + `notes_confirmed_at` timestamp to sessions table
- Agent 3 (Report Writer) returns 409 if tester has not confirmed notes
- Agent 4 (Synthesizer) returns 409 with progress if any testers still unconfirmed
- Human-in-the-loop checkpoint: no report generates without tester sign-off

#### Auto-Trigger Chain
**File:** `platform/src/app/api/sessions/[id]/notes/route.ts`

- Tester confirms notes (PATCH) → automatically triggers Agent 3 report generation
- After Agent 3 completes → checks if all sessions for job are confirmed
- All confirmed → automatically triggers Agent 4 master aggregation
- Non-blocking: trigger failures don't break notes confirmation

### OpenClaw Integration

#### Auth Module
**File:** `platform/src/lib/auth/openclaw.ts`

- `validateOpenClawToken()` validates Bearer token against `OPENCLAW_API_TOKEN`
- Used as fallback auth in `/api/ai`, `/api/reports`, `/api/reports/job/[id]`
- Allows OpenClaw agent to call platform endpoints without Supabase session

#### WhatsApp Job Queue (OpenClaw + Composio)
**Files:**
- `supabase/migrations/20260306_whatsapp_job_queue.sql`
- `platform/src/app/api/whatsapp/*` (5 routes: send-job, accept, decline, mark-sent, pending-jobs)

- `whatsapp_job_queue` table for async job delivery
- `whatsapp_number` column on tester_profiles
- Queue-based architecture: OpenClaw agent polls via Composio's Supabase MCP tools
- Status lifecycle: pending → sent → accepted/declined/expired

### Session Analysis (Agent 2)

#### 3-Stream Element Correlation Engine
**File:** `platform/src/app/api/sessions/[id]/analyze/route.ts`

- Correlates browser events + facial snapshots + voice transcripts by element selector
- Builds element profiles: rage clicks, emotions, speech, ARIA attributes
- Scores elements by issue signal strength (rage clicks weighted 10x)
- 30-second timeline buckets for activity visualisation
- Inter-agent context: Agent 1 chat notes passed to Agent 2
- Idempotent: returns existing AI notes if already analysed

### Documentation

- New `docs/flock-multi-agent-architecture.md` — 4-agent pipeline architecture for hackathon judges

### Database Changes

- `20260306_whatsapp_job_queue.sql` — WhatsApp job queue table + tester WhatsApp number
- `20260307_notes_confirmed.sql` — `sessions.notes_confirmed` boolean + timestamp + partial index

### Dependencies

No new npm dependencies added. All integrations use native fetch.

---

## [v0.2.0 - March 5, 2026]

### Security Fixes

#### Token Validation on Session Completion
**File:** `platform/src/app/api/sessions/[id]/complete/route.ts`

- Added mandatory token validation before completing sessions
- Tokens are checked against `session_tokens` table
- Validates token hasn't expired (24h TTL)
- Returns 401 if token invalid or missing
- This prevents unauthorized session completion and payout creation

**Impact:** Testers can no longer complete sessions without valid token from initial Telegram link

#### Auth Requirement on Job Notification
**File:** `platform/src/app/api/telegram/job-notify/route.ts`

- Added user authentication check at route entry point
- Only authenticated users (with valid Supabase session) can trigger job notifications
- Returns 401 if user not authenticated
- Prevents public abuse of notification system

**Impact:** Job notification can only be triggered by logged-in clients/users, not public actors

#### Middleware Security Narrowing
**File:** `platform/src/middleware.ts`

- Narrowed matcher to exclude static assets, Next.js internals, images
- Pattern now excludes: `_next/static`, `_next/image`, `favicon.ico`, image files
- Reduces unnecessary session validation overhead
- Improves security by not middleware-checking user-uploaded assets

**Impact:** Faster page loads, cleaner logs, reduced surface area for session attacks

### New Features

#### Session Token Threading in Extension
**Files:**
- `extension/src/background.js` (START_SESSION, COMPLETE_SESSION handlers)
- Extension message flow documentation

- Extension now receives and stores `sessionToken` in START_SESSION message
- Token passed through to background service worker
- COMPLETE_SESSION request includes token in body
- Enables end-to-end session authentication

**Security Benefit:** Session completion now tied to initial token, preventing replay attacks

#### Environment Variable Documentation
**File:** `platform/.env.local.example`

- Added `TELEGRAM_BOT_TOKEN` to example env file
- Critical for Telegram bot functionality (was previously undocumented)
- Developers must set this var for job notifications to work

**Impact:** Clear onboarding path for Telegram integration setup

### Documentation

#### New Documentation Files

1. **`platform/docs/API.md`** (comprehensive API reference)
   - All endpoints documented with request/response examples
   - Auth requirements clearly marked (None, Token, User, Webhook)
   - Message types for extension communication
   - Error responses and status codes
   - Rate limiting notes and future enhancements
   - Testing examples (curl commands)

2. **`platform/docs/SECURITY.md`** (security architecture)
   - Authentication layers (Supabase, session tokens, webhooks)
   - Detailed token validation flow
   - API security patterns (public vs protected endpoints)
   - Middleware security implementation
   - Database RLS policies
   - Environment variable management
   - Chrome extension security and XSS protection
   - OWASP Top 10 coverage matrix
   - Incident response procedures

3. **`QUICKSTART.md`** (getting started guide)
   - Prerequisites and setup steps
   - Environment variable configuration
   - Platform and extension installation
   - Creating test data (jobs, sessions)
   - Running test sessions
   - Troubleshooting common issues
   - Development workflows
   - Next steps and resource links

#### Updated Memory Files

- **`env-vars.md`** — Added TELEGRAM_BOT_TOKEN documentation and secret management notes
- **`extension.md`** — Documented session token threading through lifecycle, updated API endpoint table with auth column
- **`telegram-integration.md`** — Added security validation details to `/api/telegram/job-notify`, documented token creation and 24h TTL
- **`architecture.md`** — Comprehensive API routes table with auth requirements for all endpoints
- **`MEMORY.md`** — Updated project status timestamp (March 5) and listed recent security changes

### Breaking Changes

**None.** All changes are backwards compatible with existing code. Token validation gracefully handles missing tokens with 401 responses.

### Migration Steps for Developers

1. **Pull latest code:**
   ```bash
   git pull origin main
   ```

2. **Update .env.local:**
   ```bash
   cp platform/.env.local.example platform/.env.local
   # Add TELEGRAM_BOT_TOKEN=your-token-here
   ```

3. **Rebuild extension:**
   ```bash
   cd extension
   npm run build
   ```

4. **Reload extension in Chrome:**
   - Go to `chrome://extensions/`
   - Click reload icon on Latch extension

5. **Restart platform:**
   ```bash
   cd platform
   npm run dev
   ```

### Testing the Changes

#### Test Session Token Validation
```bash
# This should fail (no token)
curl -X POST http://localhost:3000/api/sessions/test-id/complete \
  -H "Content-Type: application/json" \
  -d '{"duration_seconds": 600}'
# Expected: 401 Token required

# This should fail (invalid token)
curl -X POST http://localhost:3000/api/sessions/test-id/complete \
  -H "Content-Type: application/json" \
  -d '{"duration_seconds": 600, "token": "invalid"}'
# Expected: 401 Invalid token
```

#### Test Job Notify Auth
```bash
# This should fail (no user session)
curl -X POST http://localhost:3000/api/telegram/job-notify \
  -H "Content-Type: application/json" \
  -d '{"job_id": "test-id"}'
# Expected: 401 Unauthorized
```

#### Test Extension Token Threading
1. Create a session via Telegram job notification
2. Copy the session link: `/go/{sessionId}?token={token}`
3. Open in browser
4. Extension should:
   - Extract sessionId and token from URL
   - Pass token to background worker in START_SESSION
   - Send token in COMPLETE_SESSION request
5. Session completion should succeed (token validated)

### Known Issues

- None at this time

### Performance Impact

- **Improved:** Middleware now skips static asset validation (faster page load)
- **Negligible:** Token validation is single DB query (indexed on token + session_id)
- **No impact:** Job notify auth check is already DB round-trip for user validation

### Database Changes

**No schema changes required.** Uses existing tables:
- `session_tokens` (already exists with token, session_id, expires_at columns)
- Auth validation uses existing `auth.users` JWT validation

### Dependencies

**No new dependencies added.**

### Contributors

- Backend security: Token validation, auth checks
- Documentation: API reference, security guide, quickstart

---

## [v0.1.0 - March 2, 2026]

Initial scaffold release. See `project-structure.md` for full file list.

- Core platform structure (Next.js 14)
- Extension skeleton with message passing
- Supabase schema and migrations
- Basic UI components
- Stripe Connect integration
- Telegram bot integration
- Database RLS policies

---

## Future Roadmap

- [ ] **Phase 5:** Live testing UI polish, real-time collaboration
- [ ] **Phase 6:** Voice/audio upload to Supabase Storage
- [ ] **Phase 7:** Enhanced security (rate limiting, CSRF, audit logging)
- [ ] **Phase 8:** Admin dashboard for ops team
- [ ] **Phase 9:** Payment flows and tax compliance
- [ ] **Phase 10:** Mobile app (React Native)

---

## How to Report Security Issues

1. **Do NOT open a public GitHub issue**
2. Email security concerns to: [contact email TBD]
3. Include: affected component, steps to reproduce, potential impact
4. We'll acknowledge within 24h and provide fix timeline

---

## Documentation References

All changes documented in:
- `platform/docs/API.md` — API endpoint specifications
- `platform/docs/SECURITY.md` — Security architecture and patterns
- `/Users/nicolaraimondo/.claude/projects/-Users-nicolaraimondo-OpenScouter-VS-Code/memory/` — Architectural decisions and setup guides

View these files for complete details on implementation and usage.
