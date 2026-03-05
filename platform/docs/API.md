# OpenScouter Platform API

**Last Updated:** March 5, 2026

## Overview
REST API for the OpenScouter accessibility testing platform. Supports session management, event tracking, report generation, Telegram integration, and Stripe webhooks.

## Authentication

### No Auth
Endpoints called by the public web (e.g., `/api/ai`, `/api/sessions` for event uploads):
- No authentication required
- Session ID alone identifies the tester's session

### Token Auth
Endpoints requiring a valid `session_token` from the `session_tokens` table:
- `GET /api/sessions/{id}/details?token={token}` — Fetch session briefing
- `POST /api/sessions/{id}/complete` — Mark session as completed
- Token format: 48-char hex string (randomBytes(24).toString('hex'))
- Token TTL: 24 hours from creation

### User Auth
Endpoints requiring authenticated Supabase user session:
- `POST /api/telegram/job-notify` — Batch notify testers
- Validated via `supabase.auth.getUser()`
- Returns 401 if user not found

### Webhook Auth
- `POST /api/webhooks/stripe` — Signature verification via `stripe.webhooks.constructEvent()`

---

## Session Lifecycle API

### POST /api/sessions/{id}/details
**Description:** Fetch session configuration and task details (briefing overlay)

**Auth:** Token (query param)

**Request:**
```
GET /api/sessions/{id}/details?token=abc123def456...
```

**Response (200):**
```json
{
  "id": "uuid",
  "job_id": "uuid",
  "target_url": "https://example.com",
  "tasks": [
    { "id": "uuid", "title": "Task 1", "description": "...", "steps": 3 },
    { "id": "uuid", "title": "Task 2", "description": "...", "steps": 2 }
  ],
  "job_title": "Accessibility Audit",
  "organization_name": "Acme Inc",
  "estimated_duration": 20,
  "pay_amount": 25.00
}
```

**Error (401):**
```json
{ "error": "Invalid token" }
```

---

### POST /api/sessions/{id}/complete
**Description:** Mark session as completed and create payout record

**Auth:** Token (in body)

**Request:**
```json
{
  "duration_seconds": 1200,
  "token": "abc123def456..."
}
```

**Response (200):**
```json
{
  "success": true,
  "session_id": "uuid",
  "status": "completed",
  "duration_seconds": 1200,
  "payout_amount": 25.00
}
```

**Errors:**
- 401 — Token required / Invalid token / Token expired
- 404 — Session not found
- 500 — DB error

**Logic:**
1. Validates token exists, matches session_id, hasn't expired
2. Updates session status → "completed", sets ended_at, duration_seconds
3. Fetches job pay_per_session amount
4. Creates payout record (status: pending, currency: GBP)

---

## Event Tracking API

### POST /api/sessions/events
**Description:** Batch insert cursor, click, scroll, keyboard events

**Auth:** None

**Request:**
```json
{
  "session_id": "uuid",
  "events": [
    {
      "type": "click",
      "timestamp": "2026-03-05T10:30:00Z",
      "x": 100,
      "y": 200,
      "element_selector": "button.submit",
      "page_url": "https://example.com/form"
    },
    {
      "type": "input",
      "timestamp": "2026-03-05T10:30:05Z",
      "element_selector": "input#email",
      "page_url": "https://example.com/form"
    }
  ]
}
```

**Response (200):**
```json
{ "success": true, "inserted": 2 }
```

---

### POST /api/sessions/facial
**Description:** Batch insert emotion signals from DeepFace analysis

**Auth:** None

**Request:**
```json
{
  "session_id": "uuid",
  "signals": [
    {
      "timestamp": "2026-03-05T10:30:00Z",
      "dominant_emotion": "neutral",
      "emotions": {
        "angry": 0.0,
        "disgust": 0.0,
        "fear": 0.0,
        "happy": 0.1,
        "neutral": 0.85,
        "sad": 0.0,
        "surprise": 0.05
      },
      "element_selector": "button.help"
    }
  ]
}
```

**Response (200):**
```json
{ "success": true, "inserted": 1 }
```

---

### POST /api/sessions/voice
**Description:** Batch insert transcribed voice segments (Web Speech API)

**Auth:** None

**Request:**
```json
{
  "session_id": "uuid",
  "segments": [
    {
      "timestamp": "2026-03-05T10:30:00Z",
      "transcript": "The button is not clear",
      "confidence": 0.95,
      "language": "en-GB",
      "element_selector": "button.help"
    }
  ]
}
```

**Response (200):**
```json
{ "success": true, "inserted": 1 }
```

---

## AI/Chat API

### POST /api/ai
**Description:** Latch Guide chat endpoint (AI assistance during testing)

**Auth:** None

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "How do I fill this form?" },
    { "role": "assistant", "content": "First, enter your email in the text field..." }
  ],
  "sessionId": "uuid" (optional)
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Click the 'Submit' button to complete...",
  "provider": "claude"
}
```

**Logic:**
- Routes to AI provider (`getChatProvider()`) based on env vars:
  - FLock API (hackathon)
  - Claude (production analysis)
  - GPT-4o (production chat)

---

## Telegram Integration API

### POST /api/telegram/webhook
**Description:** Receive Telegram callback queries and /start command

**Auth:** None

**Request (example callback query):**
```json
{
  "callback_query": {
    "id": "tg-callback-123",
    "from": { "id": 123456, "first_name": "John" },
    "data": "accept:https://app.openscouter.app/go/sess-abc123?token=xyz789"
  }
}
```

**Response (200):**
```json
{ "success": true }
```

**Logic:**
- **accept:{sessionLink}** — User clicks "Accept Job"
  - Sends session link to chat
  - Updates job_notifications status → "accepted"
  - Answers callback query
- **decline** — User clicks "Decline Job"
  - Shows friendly message
  - Updates job_notifications status → "declined"

---

### POST /api/telegram/job-notify
**Description:** Batch notify matching testers for a new job posting

**Auth:** Authenticated user (Supabase)

**Request:**
```json
{
  "job_id": "uuid"
}
```

**Response (200):**
```json
{
  "success": true,
  "job_id": "uuid",
  "notified": 3,
  "results": [
    { "tester_id": "uuid", "status": "sent" },
    { "tester_id": "uuid", "status": "already_notified" },
    { "tester_id": "uuid", "status": "send_failed: timeout" }
  ]
}
```

**Security:**
- Returns 401 if user not authenticated
- Validates user via `supabase.auth.getUser()`

**Logic:**
1. Fetches job with required_nd_categories
2. Finds testers with:
   - Telegram chat_id linked
   - ND categories matching job requirements (or all if no requirement)
3. For each tester:
   - Skips if already notified for this job
   - Creates new session (status: "scheduled")
   - Generates 24h-expiry session token
   - Sends Telegram message with job offer + accept/decline buttons
   - Records in job_notifications table
4. Returns results array with per-tester status

**Telegram Message Format:**
```
Hi [TesterName],

There's a new accessibility testing job available:

Job: [JobTitle]
Client: [OrganizationName]
Estimated Duration: [Minutes] minutes
Pay: £[Amount]

Topic: [NDCategory]

Click a button below to respond:
```

---

### POST /api/telegram/send-job
**Description:** Send job offer to a specific tester's Telegram

**Auth:** User (implicit — tester can only send to their own session)

**Request:**
```json
{
  "tester_id": "uuid",
  "job_id": "uuid"
}
```

**Response (200):**
```json
{
  "success": true,
  "tester_id": "uuid",
  "message_sent": true
}
```

---

## Report Generation API

### POST /api/reports
**Description:** Generate accessibility report from completed session data

**Auth:** None (session ID identifies tester)

**Request:**
```json
{
  "session_id": "uuid",
  "include_insights": true
}
```

**Response (200):**
```json
{
  "id": "uuid",
  "session_id": "uuid",
  "title": "Accessibility Report — Example.com",
  "summary": "...",
  "issues": [
    {
      "severity": "critical",
      "wcag_code": "2.4.3",
      "description": "Focus indicator not visible",
      "context": "Submit button"
    }
  ],
  "insights": [
    {
      "type": "pattern",
      "description": "User struggled with form labels..."
    }
  ]
}
```

---

## Stripe Webhooks API

### POST /api/webhooks/stripe
**Description:** Receive Stripe Connect account and payout events

**Auth:** Webhook signature (stripe-signature header)

**Events Handled:**
- `account.updated` — Stripe Express account updated
- `payout.paid` — Payout completed → update payout record status
- `payout.failed` — Payout failed → mark as failed

**Response (200):**
```json
{ "received": true }
```

---

## Auth Callback API

### GET /api/auth/callback
**Description:** OAuth callback from Supabase Auth

**Query Params:**
- `code` — Authorization code
- `state` — CSRF protection state

**Response:**
- Redirects to `/dashboard` on success
- Redirects to `/login` on error

---

## Session Management from Extension

### Message: START_SESSION
**From:** Content script → Background service worker

```javascript
chrome.runtime.sendMessage({
  type: 'START_SESSION',
  sessionId: 'uuid',
  sessionToken: 'abc123...',  // NEW: Session token for COMPLETE_SESSION
  apiUrl: 'https://app.openscouter.app',
  targetUrl: 'https://example.com',
  jobTitle: 'Accessibility Audit',
  payAmount: 25.00,
  steps: [/* task steps */]
}, response => {
  console.log('Session started:', response.success);
});
```

**Background Worker Action:**
- Stores sessionToken in activeSession
- Broadcasts SESSION_STARTED to all tabs

---

### Message: COMPLETE_SESSION
**From:** Content script → Background service worker

```javascript
chrome.runtime.sendMessage({
  type: 'COMPLETE_SESSION',
  durationSeconds: 1200
}, response => {
  console.log('Session completed:', response);
  // { success: true, data: { payout_amount: 25.00, ... } }
});
```

**Background Worker Action:**
1. Calculates duration (param or elapsed time)
2. Sends POST /api/sessions/{id}/complete with token
3. Updates local session state
4. Notifies content script

---

## Error Responses

### 400 — Bad Request
```json
{ "error": "job_id required" }
```

### 401 — Unauthorized
```json
{ "error": "Unauthorized" }
```
or
```json
{ "error": "Invalid token" }
```

### 404 — Not Found
```json
{ "error": "Session not found" }
```

### 500 — Server Error
```json
{ "error": "Internal server error" }
```

---

## Rate Limiting
Currently no rate limiting. Implement if needed:
- Telegram job-notify: 10 requests/min per user
- Session events: 100 requests/min per session
- AI chat: 20 requests/min per session

---

## Testing

### Local Setup
```bash
cd platform
npm run dev
```

Extension will hit `http://localhost:3000/api/*` (NEXT_PUBLIC_APP_URL)

### Test Job Notification
```bash
curl -X POST http://localhost:3000/api/telegram/job-notify \
  -H "Content-Type: application/json" \
  -d '{"job_id": "YOUR_JOB_ID"}' \
  -H "Cookie: sb-auth-token=YOUR_TOKEN"
```

### Test Session Completion
```bash
curl -X POST http://localhost:3000/api/sessions/UUID/complete \
  -H "Content-Type: application/json" \
  -d '{"duration_seconds": 600, "token": "YOUR_TOKEN"}'
```

---

## Related Documentation
- `extension.md` — Extension message types and session lifecycle
- `telegram-integration.md` — Bot setup, webhook registration, UI flows
- `env-vars.md` — API keys and secrets required
- `architecture.md` — Database schema, routes, design system
