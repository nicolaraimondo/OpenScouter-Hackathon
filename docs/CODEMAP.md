# OpenScouter Codemap

**Last Updated:** March 7, 2026

---

## Directory Tree

```
OpenScouter/
├── platform/                           # Next.js 14 web application
│   ├── src/
│   │   ├── app/                        # App Router (pages + API routes)
│   │   │   ├── (auth)/                 # Login, register, forgot-password, verify
│   │   │   ├── (dashboard)/            # Protected: dashboard, tests, jobs, sessions,
│   │   │   │                             reports, earnings, admin, settings
│   │   │   ├── api/                    # RESTful API endpoints (28 routes)
│   │   │   │   ├── ai/                 # Agent 1: Chat Guide
│   │   │   │   ├── auth/callback/      # Supabase auth callback
│   │   │   │   ├── jobs/               # Job CRUD
│   │   │   │   ├── proxy/              # Proxy utilities (asset, deepface)
│   │   │   │   ├── reports/            # Agent 3 + Agent 4 report generation
│   │   │   │   │   ├── route.ts        # POST: individual session report (Agent 3)
│   │   │   │   │   └── job/[id]/       # POST: master job aggregation (Agent 4)
│   │   │   │   ├── sessions/           # Session lifecycle + data ingestion
│   │   │   │   │   ├── route.ts        # POST: create session
│   │   │   │   │   ├── events/         # POST: browser event batch upload
│   │   │   │   │   ├── facial/         # POST: facial snapshot upload
│   │   │   │   │   ├── voice/          # POST: voice segment upload
│   │   │   │   │   └── [id]/
│   │   │   │   │       ├── analyze/    # POST: Agent 2 session analysis
│   │   │   │   │       ├── complete/   # POST: end session + create payout
│   │   │   │   │       ├── details/    # GET: session briefing data
│   │   │   │   │       ├── feedback/   # POST: tester feedback
│   │   │   │   │       └── notes/      # GET + PATCH: tester note review
│   │   │   │   ├── telegram/           # Telegram Bot integration
│   │   │   │   │   ├── webhook/        # POST: incoming bot updates
│   │   │   │   │   ├── job-notify/     # POST: match testers + send offers
│   │   │   │   │   ├── send-job/       # POST: send individual offer
│   │   │   │   │   ├── setup/          # POST: register webhook URL
│   │   │   │   │   └── check-connection/ # GET: verify bot connectivity
│   │   │   │   ├── webhooks/stripe/    # POST: Stripe webhook handler
│   │   │   │   └── whatsapp/           # OpenClaw WhatsApp integration
│   │   │   │       ├── send-job/       # POST: queue job for WhatsApp
│   │   │   │       ├── accept/         # POST: tester accepts
│   │   │   │       ├── decline/        # POST: tester declines
│   │   │   │       ├── mark-sent/      # POST: mark message as sent
│   │   │   │       └── pending-jobs/   # GET: poll pending queue items
│   │   │   ├── go/[sessionId]/         # Session redirect from Telegram link
│   │   │   └── session/[id]/
│   │   │       ├── brief/             # Session briefing page
│   │   │       └── live/              # Live testing UI (resizable panels)
│   │   ├── components/                 # React components
│   │   │   ├── ui/                     # Primitives (Button, Card, Badge, Input, etc.)
│   │   │   ├── layout/                # AppShell, Sidebar, Topbar, BottomNav
│   │   │   ├── marketing/             # Landing page sections (Hero, Features, CTA)
│   │   │   ├── dashboard/             # Dashboard cards and panels
│   │   │   └── auth/                  # Auth form components
│   │   ├── lib/
│   │   │   ├── ai/
│   │   │   │   ├── provider.ts        # FLock provider singleton (OpenAI-compatible)
│   │   │   │   ├── agent-runner.ts    # Primary/fallback model strategy (4 agents)
│   │   │   │   └── prompts.ts         # System prompts for all 4 agents
│   │   │   ├── auth/
│   │   │   │   └── openclaw.ts        # OpenClaw Bearer token validation
│   │   │   ├── supabase/
│   │   │   │   ├── client.ts          # Browser client (SSR-compatible)
│   │   │   │   ├── server.ts          # Server client (cookie-based)
│   │   │   │   ├── admin.ts           # Admin client (bypasses RLS)
│   │   │   │   └── middleware.ts      # Session refresh middleware
│   │   │   ├── telegram/
│   │   │   │   └── bot.ts            # Telegram Bot API wrapper
│   │   │   ├── stripe/
│   │   │   │   └── client.ts         # Stripe Connect client
│   │   │   └── utils.ts              # Utility functions (cn, formatCurrency)
│   │   ├── hooks/                      # Custom React hooks
│   │   ├── types/
│   │   │   └── database.ts           # TypeScript types matching schema
│   │   ├── data/                       # Static data (industries, features)
│   │   └── middleware.ts              # Auth middleware (excludes static assets)
│   ├── docs/
│   │   ├── API.md                     # Comprehensive API reference
│   │   └── SECURITY.md               # Security architecture guide
│   ├── e2e/                            # Playwright E2E tests
│   ├── public/                         # Static assets, favicon, images
│   └── package.json
│
├── extension/                          # Chrome Extension (Manifest v3)
│   ├── src/
│   │   ├── background.js             # Service worker: session state, event relay
│   │   ├── content.js                # Content script: session lifecycle, interaction tracking
│   │   ├── content.css               # Overlay and widget styles
│   │   ├── session-detect.js         # URL parameter detection (_os_session)
│   │   └── modules/                   # 17 feature modules
│   │       ├── briefing-overlay.js   # Job briefing before session start
│   │       ├── briefing-styles.js    # Briefing overlay styles
│   │       ├── toolbar.js            # In-page testing toolbar
│   │       ├── toolbar-styles.js     # Toolbar styles
│   │       ├── notes-review-overlay.js # Tester notes review UI (human-in-the-loop)
│   │       ├── notes-review-styles.js  # Notes review styles
│   │       ├── mini-chat.js          # Live AI chat widget (Agent 1)
│   │       ├── face-tracker.js       # Webcam emotion detection
│   │       ├── voice-capture.js      # Microphone transcription
│   │       ├── cursor-tracker.js     # Cursor movement tracking
│   │       ├── element-context.js    # Element metadata extraction (ARIA, roles)
│   │       ├── event-buffer.js       # Event batching (5s intervals, 50 event cap)
│   │       ├── session-detector.js   # Session parameter detection
│   │       ├── session-clock.js      # Session duration timer
│   │       ├── feedback-overlay.js   # Post-session feedback form
│   │       ├── feedback-styles.js    # Feedback overlay styles
│   │       └── screenshot.js         # Screen capture utility
│   ├── public/
│   │   ├── popup.html                # Extension popup
│   │   ├── popup.js                  # Popup logic
│   │   └── icons/                    # Extension icons (16, 48, 128)
│   ├── manifest.json                  # Extension manifest (v3)
│   ├── build.mjs                      # Build script (esbuild)
│   └── package.json
│
├── supabase/
│   ├── schema.sql                     # Full schema (19 tables, RLS, 13 enums, indexes)
│   └── migrations/                    # 8 SQL migration files
│       ├── 20260304_add_element_correlation.sql
│       ├── 20260304_deepface_schema.sql
│       ├── 20260304_session_tokens_and_notifications.sql
│       ├── 20260305_enhanced_reports.sql
│       ├── 20260305_job_reports.sql
│       ├── 20260305_job_demographics.sql
│       ├── 20260306_whatsapp_job_queue.sql
│       └── 20260307_notes_confirmed.sql
│
├── docs/
│   ├── flock-multi-agent-architecture.md  # 4-agent AI pipeline architecture
│   ├── CODEMAP.md                         # This file
│   └── INTEGRATIONS.md                    # External service integrations
│
├── .planning/codebase/                # Architecture analysis (7 files)
│   ├── ARCHITECTURE.md
│   ├── STACK.md
│   ├── STRUCTURE.md
│   ├── CONCERNS.md
│   ├── CONVENTIONS.md
│   ├── INTEGRATIONS.md
│   └── TESTING.md
│
├── README.md                          # Project overview (hackathon showcase)
├── CHANGELOG.md                       # Version history
├── DOCUMENTATION.md                   # Documentation index
├── QUICKSTART.md                      # Setup guide
├── CONTENT-STRATEGY.md                # Marketing content strategy
├── LICENSE
└── package.json                       # Monorepo scripts
```

---

## API Route Map

| Route | Method | Auth | Agent | Purpose |
|-------|--------|------|-------|---------|
| `/api/ai` | POST | User or OpenClaw | Agent 1 (Chat Guide) | Live session AI chat |
| `/api/auth/callback` | GET | None | — | Supabase auth callback |
| `/api/jobs` | POST | User | — | Create job |
| `/api/proxy` | POST | None | — | URL proxy |
| `/api/proxy/asset` | GET | None | — | Asset proxy |
| `/api/proxy/deepface` | POST | None | — | DeepFace emotion API proxy |
| `/api/reports` | POST | User or OpenClaw | Agent 3 (Report Writer) | Generate session report |
| `/api/reports/job/[id]` | POST | User or OpenClaw | Agent 4 (Synthesizer) | Generate master job report |
| `/api/sessions` | POST | None | — | Create session / ingest events |
| `/api/sessions/events` | POST | None | — | Browser event batch upload |
| `/api/sessions/facial` | POST | None | — | Facial snapshot upload |
| `/api/sessions/voice` | POST | None | — | Voice segment upload |
| `/api/sessions/[id]/analyze` | POST | Token | Agent 2 (Analyst) | Post-session analysis |
| `/api/sessions/[id]/complete` | POST | Token | — | End session + create payout |
| `/api/sessions/[id]/details` | GET | Token | — | Session briefing data |
| `/api/sessions/[id]/feedback` | POST | Token | — | Tester feedback submission |
| `/api/sessions/[id]/notes` | GET | Token | — | Fetch session notes |
| `/api/sessions/[id]/notes` | PATCH | Token | — | Confirm/edit notes + trigger pipeline |
| `/api/telegram/webhook` | POST | Webhook | — | Incoming Telegram updates |
| `/api/telegram/job-notify` | POST | User | — | Match testers + send job offers |
| `/api/telegram/send-job` | POST | User | — | Send individual job offer |
| `/api/telegram/setup` | POST | User | — | Register webhook URL |
| `/api/telegram/check-connection` | GET | User | — | Verify bot connectivity |
| `/api/webhooks/stripe` | POST | Webhook | — | Stripe event handler |
| `/api/whatsapp/send-job` | POST | OpenClaw | — | Queue job for WhatsApp |
| `/api/whatsapp/accept` | POST | OpenClaw | — | Tester accepts via WhatsApp |
| `/api/whatsapp/decline` | POST | OpenClaw | — | Tester declines |
| `/api/whatsapp/mark-sent` | POST | OpenClaw | — | Mark message as sent |
| `/api/whatsapp/pending-jobs` | GET | OpenClaw | — | Poll pending queue items |

**Auth types:** User = Supabase JWT, Token = session token (24h), OpenClaw = Bearer token, Webhook = signature verification

---

## AI Agent Map

| Agent | Config Key | System Prompt | Primary Model | Fallback Model | Endpoint |
|-------|-----------|---------------|---------------|----------------|----------|
| Chat Guide | `chatGuide` | `LATCH_GUIDE_SYSTEM` | MiniMax M2.1 | Kimi K2 Thinking | `/api/ai` |
| Analyst | `analyst` | `SESSION_NOTE_SYSTEM` | MiniMax M2.1 | Kimi K2 Thinking | `/api/sessions/[id]/analyze` |
| Report Writer | `reportWriter` | `REPORT_ANALYSIS_SYSTEM` | MiniMax M2.1 | Kimi K2 Thinking | `/api/reports` |
| Synthesizer | `synthesizer` | `JOB_REPORT_SYSTEM` | MiniMax M2.1 | Kimi K2 Thinking | `/api/reports/job/[id]` |

**Files:**
- Provider: `platform/src/lib/ai/provider.ts`
- Agent runner: `platform/src/lib/ai/agent-runner.ts`
- System prompts: `platform/src/lib/ai/prompts.ts`

---

## Extension Module Map

| Module | Purpose | Data Flow |
|--------|---------|-----------|
| `briefing-overlay.js` | Job briefing before session start | Reads session details → shows task list + consent |
| `toolbar.js` | In-page testing toolbar | Controls session state, shows timer |
| `notes-review-overlay.js` | Tester notes review (human-in-the-loop) | Fetches AI notes → tester edits/confirms → PATCH /notes |
| `mini-chat.js` | Live AI chat widget | Tester messages → POST /api/ai → display response |
| `face-tracker.js` | Webcam emotion detection | Captures frames → POST /sessions/facial |
| `voice-capture.js` | Microphone transcription | Web Speech API → POST /sessions/voice |
| `cursor-tracker.js` | Cursor movement tracking | mousemove events → event buffer |
| `element-context.js` | Element metadata extraction | Extracts ARIA labels, roles, selectors from hovered elements |
| `event-buffer.js` | Event batching (5s intervals) | Buffers events → POST /sessions/events (50 event cap) |
| `session-detector.js` | Session parameter detection | Reads `_os_session` URL param → starts session |
| `session-clock.js` | Session duration timer | Tracks elapsed time for toolbar display |
| `feedback-overlay.js` | Post-session feedback form | Shows feedback form → POST /sessions/[id]/feedback |
| `screenshot.js` | Screen capture utility | html2canvas → blob for evidence |
| `briefing-styles.js` | Briefing overlay CSS | Injects styles for briefing overlay |
| `toolbar-styles.js` | Toolbar CSS | Injects styles for toolbar |
| `notes-review-styles.js` | Notes review CSS | Injects styles for notes overlay |
| `feedback-styles.js` | Feedback overlay CSS | Injects styles for feedback form |

---

## Database Schema Summary

| Table | Key Columns | RLS | Purpose |
|-------|-------------|-----|---------|
| `profiles` | id, email, full_name, role | Yes | User accounts (extends auth.users) |
| `tester_profiles` | user_id, nd_categories, whatsapp_number | Yes | Tester-specific data |
| `organizations` | name, slug | Yes | Client companies |
| `org_members` | organization_id, user_id, role | Yes | Org membership |
| `jobs` | title, target_url, organization_id, status | Yes | Testing jobs |
| `job_applications` | job_id, tester_id, status | Yes | Tester applications |
| `sessions` | job_id, tester_id, status, notes_confirmed | Yes | Testing sessions |
| `session_tasks` | session_id, title, order_index | Yes | Ordered task list per session |
| `session_events` | session_id, event_type, element_selector | Yes | Browser interaction events |
| `facial_snapshots` | session_id, emotion, confidence | Yes | Webcam emotion data |
| `voice_segments` | session_id, transcript | Yes | Voice transcription data |
| `session_notes` | session_id, author_type, content, severity | Yes | AI + tester notes |
| `session_feedback` | session_id, rating, comment | Yes | Post-session tester feedback |
| `reports` | session_id, accessibility_score, summary | Yes | Individual session reports (Agent 3) |
| `report_insights` | report_id, category, severity, wcag_criterion | Yes | Report findings |
| `payouts` | tester_id, session_id, amount_gbp, status | Yes | Tester payouts via Stripe |
| `job_reports` | job_id, accessibility_score, tester_count | Yes | Master job reports (Agent 4) |
| `job_report_findings` | job_report_id, tester_frequency | Yes | Aggregated findings |
| `whatsapp_job_queue` | job_id, tester_id, status | Yes | OpenClaw WhatsApp queue |

**Enums:** user_role, session_status, job_status, application_status, payout_status, note_author, severity_level, nd_category (13 neurodivergent categories)

---

## Key Configuration Files

| File | Purpose |
|------|---------|
| `platform/.env.local.example` | Environment variable template |
| `platform/next.config.mjs` | Next.js configuration |
| `platform/tailwind.config.ts` | Tailwind CSS theme and design tokens |
| `platform/tsconfig.json` | TypeScript configuration |
| `platform/middleware.ts` | Auth middleware (excludes static assets) |
| `extension/manifest.json` | Chrome extension manifest (v3) |
| `extension/build.mjs` | Extension build script (esbuild) |
| `supabase/schema.sql` | Database schema source of truth |
| `package.json` | Monorepo scripts |

---

## Data Flow Reference

```
Business creates job
       │
       v
Telegram notifies matched testers ──── Stage 1
       │
Tester accepts → gets session link
       │
       v
Chrome Extension: briefing overlay → consent → start
       │
       v
┌─────────────────────────────────┐
│   LIVE SESSION                  │
│   3 data streams:               │     Agent 1: Chat Guide
│   • Browser events (clicks,    │◄─── real-time AI companion ─── Stage 2
│     scrolls, navigation)       │     via /api/ai
│   • Facial emotions (webcam)   │
│   • Voice transcripts (mic)    │
└──────────────┬──────────────────┘
               │
               v
Agent 2: Analyst ──────────────── Stage 3
(correlates 3 streams → element profiles)
               │
               v
Notes shown in extension overlay
Tester reviews, edits, confirms
               │
               v
Agent 3: Report Writer ────────── Stage 4
(technical report from confirmed notes)
               │
     All testers confirmed?
     No → wait | Yes ↓
               v
Agent 4: Synthesizer
(master aggregation across testers)
               │
               v
Final client report (first draft)
```
