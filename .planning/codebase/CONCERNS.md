# Codebase Concerns

**Analysis Date:** 2026-03-06

## Tech Debt

**Audio Upload Unimplemented:**
- Issue: Audio blob capture is recorded but not uploaded to Supabase Storage bucket
- Files: `extension/src/background.js` (line 375)
- Impact: Audio data collected during sessions is lost; think-aloud recordings cannot be reviewed or analyzed
- Fix approach: Implement blob upload to Supabase Storage after audio chunk is received. Add error handling and retry logic for network failures

**Large Page Components:**
- Issue: Multiple page components exceed 800 lines, making them difficult to maintain and test
- Files:
  - `platform/src/app/demo/page.tsx` (999 lines)
  - `platform/src/app/(dashboard)/tests/new/page.tsx` (834 lines)
  - `platform/src/app/compare/page.tsx` (687 lines)
  - `platform/src/app/(auth)/onboarding/page.tsx` (680 lines)
  - `platform/src/app/(dashboard)/settings/page.tsx` (439 lines)
- Impact: Harder to debug issues, slower development velocity, increased risk of regressions
- Fix approach: Break into smaller component files with clear responsibility boundaries. Extract form logic into custom hooks

**Complex Analysis Route:**
- Issue: `/api/sessions/[id]/analyze/route.ts` is 602 lines with multiple concerns in one file (data fetching, element profiling, timeline building, AI calling, parsing, persistence)
- Files: `platform/src/app/api/sessions/[id]/analyze/route.ts`
- Impact: Hard to test individual components, difficult to refactor AI provider logic independently, validation/parsing logic is tightly coupled
- Fix approach: Extract helper functions into `lib/ai/analysis.ts` and `lib/analysis/element-profiler.ts`. Create dedicated test files for profile building and parsing logic

**Minimal Test Coverage:**
- Issue: No unit tests in platform source, only 3 e2e test files; API routes lack focused test coverage
- Files: All API route files lack corresponding `.test.ts` files
- Impact: Regressions in critical paths (session validation, payout creation, token expiry) go undetected; harder to refactor with confidence
- Fix approach: Add Jest/Vitest setup with unit tests for: token validation, error code mapping, element profile building, AI response parsing

---

## Known Bugs

**Session Token Reuse After Completion:**
- Symptoms: Token validation allows re-using a token after session completion and payout is created
- Files: `platform/src/app/api/sessions/[id]/details/route.ts`, `platform/src/app/api/sessions/[id]/complete/route.ts`
- Trigger: Call `/complete` with a valid token, then use the same token to call `/analyze` or request session details again
- Workaround: Token has 24-hour expiry; subsequent calls after that time will fail
- Risk: A compromised token could theoretically be reused to analyze the session multiple times or pollute session_notes table
- Fix: Invalidate token immediately after first use on `/complete` endpoint

**Telegram Connection Upsert Race Condition:**
- Symptoms: Two concurrent `/start` commands from Telegram can cause upsert to fail, triggering update fallback which succeeds but logs error
- Files: `platform/src/app/api/telegram/webhook/route.ts` (lines 97-122)
- Trigger: Tester runs setup twice quickly (browser refresh, rapid reconnection)
- Workaround: Second attempt falls through to update which succeeds, but error is logged
- Risk: Confusion in logs, potential data inconsistency if update fails
- Fix: Add unique constraint on `(user_id)` in tester_profiles and handle conflict more gracefully without fallback

**Analyze Route Returns Incomplete on First Error:**
- Symptoms: If a single note insertion fails in the loop, remaining notes are not inserted and user gets partial results
- Files: `platform/src/app/api/sessions/[id]/analyze/route.ts` (lines 196-214)
- Trigger: Database constraint violation on one note row while processing batch
- Workaround: Can manually call `/analyze` again, idempotency will return already-inserted notes
- Risk: Data loss if network fails mid-batch, user doesn't know notes are incomplete
- Fix: Use batch insert with transaction instead of loop, return error if any note fails

---

## Security Considerations

**Session Token Exposed in URL Params:**
- Risk: Session tokens in `_os_session` URL parameter visible in browser history, logs, and referrer headers
- Files: `extension/src/background.js` (lines 73-74), `extension/src/content.js` (lines 89-91)
- Current mitigation: Tokens expire after 24 hours; only valid for single session ID
- Recommendations:
  - Consider POST-only token exchange (session ID → fetch token endpoint with HTTPS-only cookie)
  - Strip tokens from URL history after use (history.replaceState)
  - Log warning if token is accessed via HTTP

**Admin Client Bypasses RLS on Feedback:**
- Risk: `/api/sessions/[id]/feedback` uses `createAdminClient()` to insert without RLS checks; session token validation is extension-level only
- Files: `platform/src/app/api/sessions/[id]/feedback/route.ts`
- Current mitigation: Session token already validated by extension before calling this endpoint; endpoint validates session_id exists via FK
- Recommendations:
  - Add server-side session token validation to this endpoint for defense-in-depth
  - Document why admin client is needed (extension is unauthenticated)

**Unvalidated AI Response Parsing:**
- Risk: If AI API returns malicious JSON or extremely large arrays, parseAiNotes could crash or consume memory
- Files: `platform/src/app/api/sessions/[id]/analyze/route.ts` (lines 573-601)
- Current mitigation: Slice to max 8 notes (line 589); try-catch logs errors
- Recommendations:
  - Add maximum string length check on each note.content before insertion
  - Validate wcag_criterion against known WCAG criteria enum
  - Set JSON parsing limits to prevent DoS

**Telegram Bot Token Exposure Risk:**
- Risk: TELEGRAM_BOT_TOKEN could be logged or cached insecurely
- Files: `platform/src/lib/telegram/bot.ts` (not reviewed but referenced in routes)
- Current mitigation: Environment variable only
- Recommendations:
  - Ensure no logging of full token value (mask in logs)
  - Consider token rotation mechanism
  - Add rate limiting to telegram webhook endpoint

---

## Performance Bottlenecks

**Analyze Route: Inefficient Filtering in Memory:**
- Problem: Timeline building repeatedly filters events/facial/voice arrays by bucket (O(n) per bucket iteration)
- Files: `platform/src/app/api/sessions/[id]/analyze/route.ts` (lines 437-466)
- Cause: No indexed ordering on timestamp_ms; full array scan per bucket
- Improvement path: Pre-sort data once (already done), then use binary search or slice boundaries to avoid repeated full-array filters

**Voice Capture: Continuous SpeechRecognition Restart Loop:**
- Problem: If recognition stops due to silence, it restarts automatically, creating high CPU usage in quiet sessions
- Files: `extension/src/modules/voice-capture.js` (lines 73-80)
- Cause: No debounce or throttle on restart; immediately re-calls recognition.start()
- Improvement path: Add 2-second debounce before restart, or switch to MediaRecorder-only if Web Speech API is unreliable

**Element Profile Calculation: Repeated Emotion Percentage Calculation:**
- Problem: Emotion percentage recalculated on every profile object during sort, O(n²) complexity
- Files: `platform/src/app/api/sessions/[id]/analyze/route.ts` (lines 373-382)
- Cause: Calculation loop separate from initial profile building; recalculated again in scoring sort
- Improvement path: Calculate negativeEmotionPct once during profile creation, not during sort

**Database Queries Not Batched on Job Notification:**
- Problem: Job notification flow loops over matching testers and makes individual DB queries per tester
- Files: `platform/src/app/api/telegram/job-notify/route.ts` (lines 68-139)
- Cause: Session creation, token insertion, and job_notifications insert are sequential per tester
- Improvement path: Batch insert sessions, tokens, and notifications in single DB calls using arrays

---

## Fragile Areas

**Session Token Lifecycle Thread Safety:**
- Files: `extension/src/background.js`, `platform/src/app/api/sessions/[id]/details/route.ts`
- Why fragile: Token is fetched on demand, marked as used, but not invalidated; concurrent requests could see token as both used and unused
- Safe modification: Add mutual exclusion (database-level lock on token row) during first-use marking
- Test coverage: No tests for concurrent token access

**Telegram Webhook Upsert Fallback Logic:**
- Files: `platform/src/app/api/telegram/webhook/route.ts` (lines 97-122)
- Why fragile: Silently falls back to update if upsert fails; could mask real issues (permission errors, schema changes)
- Safe modification: Separate upsert and update code paths with explicit error handling; add telemetry/logging for each path
- Test coverage: No tests for error scenarios

**DeepFace Analysis Timeout Without Fallback:**
- Files: `extension/src/background.js` (lines 580-599)
- Why fragile: 15-second timeout aborts request but continues session without facial data; no graceful degradation message
- Safe modification: Add user notification when facial analysis fails; implement retry with exponential backoff
- Test coverage: No tests for timeout scenarios

**Content Script Duplicate Injection Guard:**
- Files: `extension/src/content.js` (lines 37-38)
- Why fragile: Uses global variable `window.__latchInjected` to prevent re-injection; could be deleted by page scripts
- Safe modification: Use Symbol for guard instead of property name to make it harder to accidentally override
- Test coverage: No test for injection race conditions

---

## Scaling Limits

**Session Events Table Without Archival:**
- Current capacity: 200 events per query (hardcoded limit in analyze route); ~1-2 million rows at scale
- Limit: No archival or partitioning strategy; queries will slow as table grows
- Scaling path:
  - Partition session_events by session_id or date
  - Implement archival after 90 days
  - Add indexes on (session_id, event_type, timestamp_ms)

**Telegram Job Notifications Without Deduplication:**
- Current capacity: Notification loop notifies all matching testers per job; no rate limiting
- Limit: If 1000 testers match a job, 1000 Telegram API calls are made sequentially
- Scaling path:
  - Batch telegram sends using Telegram Bot API sendMediaGroup or sendMessage with multiple recipients
  - Add queue system (Bull, RabbitMQ) for async notification processing
  - Implement exponential backoff for Telegram API failures

**AI Analysis Synchronous Call in Hot Path:**
- Current capacity: Analyze endpoint blocks until AI response completes (5-30s depending on provider)
- Limit: If multiple sessions analyze simultaneously, API threads exhaust
- Scaling path:
  - Move analysis to background job (Bull queue)
  - Return 202 Accepted immediately, notify client when complete via webhook
  - Implement circuit breaker for AI API outages

**Extension Local Storage for Session State:**
- Current capacity: Single session state object stored in chrome.storage.session
- Limit: Can only support one active test session per extension instance
- Scaling path: For multi-device scenarios, consider cloud session storage or per-tab session isolation

---

## Dependencies at Risk

**Web Speech API Browser Compatibility:**
- Risk: Web Speech API (SpeechRecognition) unavailable in non-Chromium browsers and Safari
- Impact: Voice capture silently fails in unsupported browsers; session completes without audio data
- Current mitigation: Graceful degradation, logs warning
- Migration plan: Add fallback to MediaRecorder-only mode, or document browser requirements

**DeepFace External Dependency:**
- Risk: DeepFace endpoint is user-configured, could be down or misconfigured
- Impact: Facial expression analysis fails but session continues (expected graceful degradation)
- Current mitigation: Optional feature, 15s timeout
- Migration plan: Built-in emotion detection using TensorFlow.js or similar for offline capability

**AI Provider Abstraction Incomplete:**
- Risk: Provider interface assumes chat-based API; hardcoded to FLock or Anthropic
- Impact: Switching providers requires code changes to prompt format or response parsing
- Current mitigation: None (this is by design for hackathon)
- Migration plan: Implement provider-agnostic request/response schema before production

---

## Missing Critical Features

**No Error Recovery UI in Extension:**
- Problem: If session fails (network loss, API error), tester sees broken toolbar but no recovery option
- Blocks: Testers cannot manually retry or save partial session state
- Files: `extension/src/content.js`, `extension/src/modules/toolbar.js`
- Fix: Add "Session Error" modal with "Retry" and "Save Data" buttons

**No Offline Mode:**
- Problem: If network drops during session, events and voice are buffered in memory but not persisted to disk
- Blocks: Refreshing page during network outage loses unbatched data
- Files: `extension/src/modules/event-buffer.js`
- Fix: Implement IndexedDB fallback for event buffer; sync on reconnect

**No Analytics or Monitoring:**
- Problem: No visibility into session completion rates, error frequencies, or API latency
- Blocks: Cannot identify which features are broken until testers report
- Files: All API routes, extension modules
- Fix: Add structured logging (Sentry, LogRocket, or similar); implement dashboard

**No Rate Limiting on Public APIs:**
- Problem: No protection against bot abuse on `/api/sessions/{id}/details` (no auth required)
- Blocks: Malicious actors could enumerate session IDs and extract session metadata
- Files: `platform/src/app/api/sessions/[id]/details/route.ts` and others
- Fix: Implement token bucket or sliding window rate limiter per IP; require auth for some endpoints

---

## Test Coverage Gaps

**API Route Token Validation:**
- What's not tested: Session token expiry boundary cases, malformed tokens, race conditions
- Files: `platform/src/app/api/sessions/[id]/complete/route.ts`, `platform/src/app/api/sessions/[id]/details/route.ts`, `platform/src/app/api/sessions/[id]/analyze/route.ts`
- Risk: Token validation bypass could allow unauthorized access to session data or payout creation
- Priority: HIGH

**AI Response Parsing Edge Cases:**
- What's not tested: Malformed JSON, missing fields, oversized arrays, injection attacks in notes
- Files: `platform/src/app/api/sessions/[id]/analyze/route.ts` (parseAiNotes function)
- Risk: Parsing errors could crash the endpoint or insert invalid data
- Priority: HIGH

**Extension Content Script Injection:**
- What's not tested: Multiple tabs, page navigation during session, content script injection failures
- Files: `extension/src/content.js`, `extension/src/background.js`
- Risk: Session state becomes inconsistent if content script fails to inject on cross-origin navigation
- Priority: MEDIUM

**Telegram Webhook Callback Flows:**
- What's not tested: Callback query handling, rapid accept/decline clicks, invalid callback_data
- Files: `platform/src/app/api/telegram/webhook/route.ts`
- Risk: Malformed callbacks could fail silently or leave job_notifications in inconsistent state
- Priority: MEDIUM

**Element Profile Building Logic:**
- What's not tested: Rage click detection thresholds, emotion percentage calculations, speech correlation
- Files: `platform/src/app/api/sessions/[id]/analyze/route.ts` (buildElementProfiles function)
- Risk: Incorrect profiling sends misleading accessibility insights to AI model
- Priority: MEDIUM

**Database RLS Policies:**
- What's not tested: Admin bypass verification, cross-user visibility, org isolation
- Files: `supabase/schema.sql`
- Risk: Auth bypass could expose private session data or allow unauthorized edits
- Priority: HIGH

---

## Deployment & Configuration Risk

**No Feature Flags:**
- Risk: Deploying unfinished features (audio upload) forces all users to receive them immediately
- Impact: Users encounter unimplemented functionality with no graceful fallback
- Files: All conditional features (audio, deepface, etc.)
- Fix: Implement feature flag service (LaunchDarkly, Unleash, or env-based) with per-session granularity

**No Configuration Validation at Startup:**
- Risk: Missing required env vars (TELEGRAM_BOT_TOKEN, AI provider keys) only discovered at runtime when APIs call
- Impact: Production deployment could fail silently if config is incomplete
- Files: `platform/src/lib/telegram/bot.ts`, `platform/src/lib/ai/provider.ts`
- Fix: Add startup validation script that checks all required env vars before server starts

**No Data Migration Strategy:**
- Risk: Database schema changes (enum additions, column drops) could break in-flight sessions or historical data queries
- Impact: Schema migration could corrupt session data or cause API crashes
- Files: `supabase/schema.sql`
- Fix: Implement versioned migrations with rollback capability; test migrations on staging first

---

*Concerns audit: 2026-03-06*
