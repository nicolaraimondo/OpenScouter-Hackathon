# OpenScouter Changelog

## [Unreleased - March 5, 2026]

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
