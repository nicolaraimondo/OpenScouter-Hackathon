# Codebase Structure

**Analysis Date:** 2026-03-06

## Directory Layout

```
OpenScouter/
├── platform/                    # Main Next.js 14 web application
│   ├── src/
│   │   ├── app/                # Next.js App Router (pages + routes)
│   │   │   ├── (auth)/         # Authentication pages (grouped route)
│   │   │   ├── (dashboard)/    # Protected dashboard pages (grouped route)
│   │   │   ├── api/            # API routes
│   │   │   ├── go/             # Public session redirect route
│   │   │   ├── layout.tsx       # Root layout
│   │   │   ├── error.tsx        # Global error boundary
│   │   │   ├── globals.css      # Global Tailwind styles
│   │   │   └── [other pages]/   # Marketing pages (/, /research, /about, /contact)
│   │   ├── components/         # Reusable React components
│   │   ├── lib/                # Shared utilities and integrations
│   │   ├── hooks/              # Custom React hooks
│   │   ├── types/              # TypeScript type definitions
│   │   ├── data/               # Static data (industries, features, use-cases)
│   │   └── middleware.ts        # Authentication middleware
│   ├── public/                 # Static assets (fonts, icons, images)
│   ├── e2e/                    # Playwright end-to-end tests
│   ├── docs/                   # API and security documentation
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.js
│   ├── tailwind.config.ts
│   └── .env.local.example      # Environment template
│
├── extension/                  # Chrome extension (Manifest v3)
│   ├── src/
│   │   ├── background.js       # Service worker (session state, event relay)
│   │   ├── content.js          # Content script (inject on page)
│   │   ├── content.css         # Toolbar and overlay styles
│   │   ├── session-detect.js   # Detect _os_session URL params
│   │   ├── modules/            # Feature modules
│   │   └── offscreen/          # Offscreen document for audio
│   ├── public/icons/           # Extension icons
│   ├── dist/                   # Built bundles (generated)
│   ├── manifest.json           # Chrome extension manifest
│   ├── package.json
│   └── webpack.config.js       # Build config
│
├── supabase/                   # Database schema and migrations
│   ├── schema.sql              # Full database schema (16 tables, RLS, enums)
│   └── migrations/             # SQL migration files
│
├── latch/                      # Symlink to platform (legacy, to be renamed)
│
├── scripts/                    # Utility scripts
├── store-assets/              # Chrome Web Store assets (screenshots, descriptions)
├── .git/                       # Git repository
├── .planning/                  # GSD planning documents
│   ├── codebase/               # Architecture and structure analysis (this location)
│   └── phases/                 # Implementation phase plans
│
├── DOCUMENTATION.md            # Documentation index and reading guide
├── QUICKSTART.md               # Setup and first-run guide
├── CHANGELOG.md                # Recent changes and security fixes
├── README.md                   # Project overview
└── package.json                # Root workspace package (references platform)
```

---

## Directory Purposes

**`platform/src/app/`:**
- Purpose: Page routes and API endpoints (Next.js App Router)
- Contains: React page components (.tsx), API route handlers (.ts), layouts, error boundaries
- Key files:
  - `layout.tsx` — Root layout wrapping all pages
  - `(auth)/` — Login, register, password reset, verify email (grouped by route group)
  - `(dashboard)/` — Protected pages for authenticated users (tests, jobs, reports, admin)
  - `api/` — RESTful endpoints
  - `go/[sessionId]/page.tsx` — Session redirect entry point
  - Public marketing pages: `/`, `/research`, `/for-testers`, `/about`, `/contact`, `/privacy`

**`platform/src/components/`:**
- Purpose: Reusable React components
- Contains: UI primitives, layout components, feature-specific components
- Subdirectories:
  - `ui/` — Button, Card, Badge, Input, Select, Avatar, EmptyState, ProgressSteps, CalModeToggle
  - `layout/` — Sidebar, Topbar, BottomNav, MobileDrawer, AppShell (main dashboard shell)
  - `marketing/` — Landing page sections, testimonials, hero, how-it-works, stats
  - `marketing/for-testers/` — Tester-specific landing components
  - `dashboard/` — Dashboard panels and cards (jobs list, earnings, sessions)
  - `session/` — Session-related components (playback, timeline, heatmap)
  - `auth/` — Auth form components

**`platform/src/lib/`:**
- Purpose: Shared utilities and external integrations
- Contains: Client factories, API integrations, AI abstraction, utilities
- Key files:
  - `supabase/client.ts` — Browser Supabase client (SSR-compatible)
  - `supabase/server.ts` — Server-side Supabase client (with cookie management)
  - `supabase/middleware.ts` — Session refresh and auth check
  - `supabase/admin.ts` — Admin client for privileged operations
  - `ai/provider.ts` — Swappable AI model abstraction (FLock, Claude, GPT-4o)
  - `ai/prompts.ts` — Prompt templates for different AI tasks
  - `stripe/client.ts` — Stripe.js integration for Connect payouts
  - `telegram/bot.ts` — Telegram Bot API wrapper
  - `utils.ts` — Utility functions (formatting, humanize, constants)
  - `mock-data.ts` — Fake data for development/demo
  - `nav-items.ts` — Navigation menu items

**`platform/src/hooks/`:**
- Purpose: Custom React hooks
- Contains: Reusable stateful logic
- Key files:
  - `use-telegram-poll.ts` — Poll for Telegram connection status
  - `use-in-view.ts` — Detect element in viewport (scroll detection)

**`platform/src/types/`:**
- Purpose: TypeScript type definitions
- Contains: Database schema types, API response types
- Key files:
  - `database.ts` — Full schema types (Profile, Job, Session, Report, etc.)

**`platform/src/data/`:**
- Purpose: Static content (not from database)
- Contains: Industries list, platform features, use cases
- Key files:
  - `industries.ts` — Industry options for client onboarding
  - `platform-features.ts` — Feature descriptions for marketing
  - `use-cases.ts` — Use-case examples

**`platform/public/`:**
- Purpose: Static assets served directly
- Contains: favicon, icons, images, fonts (if not using Google Fonts)

**`platform/e2e/`:**
- Purpose: Playwright end-to-end tests
- Contains: Test specs for onboarding, Telegram flow, payment flows
- Pattern: One test file per user journey (e.g., `onboarding.spec.ts`)

**`platform/docs/`:**
- Purpose: API documentation and security guides
- Contains: API reference, security architecture, deployment notes
- Key files:
  - `API.md` — Complete endpoint reference
  - `SECURITY.md` — Security architecture and RLS patterns

**`extension/src/`:**
- Purpose: Chrome extension code
- Contains: Service worker, content script, utilities
- Key files:
  - `background.js` — Service worker: session state, event batching, content script injection, webhook relay
  - `content.js` — Content script: interaction tracking, overlay injection
  - `session-detect.js` — Utility to detect _os_session params
  - `modules/` — Feature modules (e.g., click tracking, error detection, accessibility shortcuts)
  - `offscreen/` — Offscreen document for audio recording (MV3 requirement)

**`supabase/`:**
- Purpose: Database schema and migrations
- Contains: SQL schema definition, migration scripts
- Key files:
  - `schema.sql` — 16 tables (profiles, tester_profiles, jobs, sessions, session_events, reports, payouts, etc.) with RLS and indexes
  - `migrations/` — Versioned SQL files for schema updates

---

## Key File Locations

**Entry Points:**

| File | Purpose |
|------|---------|
| `platform/src/app/layout.tsx` | Root HTML template, fonts, global styles |
| `platform/src/middleware.ts` | Auth guard, JWT refresh, redirect logic |
| `platform/src/app/(auth)/login/page.tsx` | Login page entry |
| `platform/src/app/(dashboard)/dashboard/page.tsx` | Dashboard entry (tester/client/admin) |
| `platform/src/app/go/[sessionId]/page.tsx` | Session redirect from Telegram link |
| `extension/src/background.js` | Extension entry point (service worker) |

**Configuration:**

| File | Purpose |
|------|---------|
| `platform/package.json` | Dependencies, scripts |
| `platform/tsconfig.json` | TypeScript compiler options (paths: `@/` = `src/`) |
| `platform/next.config.js` | Next.js config (redirects, image optimization) |
| `platform/tailwind.config.ts` | Tailwind theme (colors, fonts, dark mode) |
| `platform/.env.local.example` | Environment variables template |
| `extension/manifest.json` | Chrome extension manifest (permissions, icons) |
| `supabase/schema.sql` | Database schema + RLS policies |

**Core Logic:**

| File | Purpose |
|------|---------|
| `platform/src/lib/ai/provider.ts` | AI model abstraction (FLock/Claude/GPT-4o) |
| `platform/src/lib/supabase/server.ts` | Server-side DB client |
| `platform/src/lib/supabase/client.ts` | Browser-side DB client |
| `platform/src/lib/telegram/bot.ts` | Telegram Bot API wrapper |
| `platform/src/lib/stripe/client.ts` | Stripe Connect integration |
| `platform/src/app/api/sessions/route.ts` | Event ingestion from extension |
| `platform/src/app/api/sessions/[id]/complete/route.ts` | Session completion + payout |
| `platform/src/app/api/telegram/job-notify/route.ts` | Job notification + session creation |
| `platform/src/app/api/telegram/webhook/route.ts` | Telegram bot message handler |

**Testing:**

| File | Purpose |
|------|---------|
| `platform/e2e/onboarding.spec.ts` | Tester onboarding flow tests |
| `platform/e2e/registration.spec.ts` | Role selection and registration tests |
| `platform/e2e/client-onboarding.spec.ts` | Client setup flow tests |
| `platform/playwright.config.ts` | Playwright configuration |

---

## Naming Conventions

**Files:**

| Pattern | Example | Usage |
|---------|---------|-------|
| `page.tsx` | `app/(dashboard)/tests/page.tsx` | Route component |
| `layout.tsx` | `app/(dashboard)/layout.tsx` | Layout wrapper |
| `route.ts` | `app/api/sessions/route.ts` | API endpoint |
| `[param].tsx` | `app/(dashboard)/tests/[id]/page.tsx` | Dynamic route segment |
| `[param]/route.ts` | `app/api/sessions/[id]/complete/route.ts` | Dynamic API route |
| `*.spec.ts` | `onboarding.spec.ts` | Playwright test |
| `.tsx` | `Button.tsx`, `card.tsx` | React components |
| `.ts` | `provider.ts`, `utils.ts` | Utilities and non-component logic |

**Directories:**

| Pattern | Example | Usage |
|---------|---------|-------|
| `(groupName)` | `(auth)`, `(dashboard)` | Route group (non-URL-affecting) |
| `[segment]` | `[sessionId]`, `[id]` | Dynamic route segment |
| `api` | `app/api` | API routes |
| `components` | `src/components` | React components |
| `lib` | `src/lib` | Shared utilities |
| `modules` | `extension/src/modules` | Feature modules |

**Variables & Functions:**

| Convention | Example |
|-----------|---------|
| camelCase | `sessionId`, `createSession`, `formatDate` |
| UPPER_SNAKE_CASE | `MOCK_TESTS`, `API_URL`, `SUPABASE_URL` |
| PascalCase | `Profile`, `SessionEvent`, `AIProvider` (types/classes) |
| `_os_*` | `_os_session`, `_os_token` (special URL params for extension) |
| `use*` | `useInView`, `useTelegramPoll` (React hooks) |

---

## Where to Add New Code

**New Page (Marketing or Dashboard):**
- **Location:** `platform/src/app/[path]/page.tsx` (public) or `platform/src/app/(dashboard)/[path]/page.tsx` (protected)
- **Process:**
  1. Create directory: `mkdir -p platform/src/app/(dashboard)/my-feature`
  2. Create `page.tsx`: React component with `"use client"` if interactive
  3. Fetch data via Supabase in server component or use `useEffect` in client component
  4. Import components from `@/components`
  5. Apply Tailwind classes with dark theme (`dark:` prefix)

**New API Route:**
- **Location:** `platform/src/app/api/[path]/route.ts`
- **Process:**
  1. Create directory: `mkdir -p platform/src/app/api/my-feature`
  2. Create `route.ts` with `export async function GET/POST/PUT()`
  3. Import `createClient` from `@/lib/supabase/server`
  4. Add auth check: `const { data: { user } } = await supabase.auth.getUser()`
  5. Validate input parameters
  6. Return `NextResponse.json({ ... }, { status: 200 })`
  7. Document in `platform/docs/API.md`

**New Component:**
- **Location:** `platform/src/components/[category]/[name].tsx`
- **Process:**
  1. Create file: `platform/src/components/my-feature/MyComponent.tsx`
  2. Export as named export: `export function MyComponent() { ... }`
  3. Accept props as typed interface
  4. Use Tailwind classes (no inline styles)
  5. Import icons from `lucide-react`
  6. If reusable UI primitive, place in `components/ui/`

**New Utility or Integration:**
- **Location:** `platform/src/lib/[category]/[name].ts`
- **Process:**
  1. Create file: `platform/src/lib/my-integration/client.ts`
  2. Export functions or classes
  3. Load config from environment variables
  4. Add validation that required env vars exist
  5. Throw descriptive errors if configuration missing

**New Database Table:**
- **Location:** `supabase/schema.sql`
- **Process:**
  1. Add `CREATE TABLE` statement after existing tables
  2. Add `ALTER TABLE enable row level security`
  3. Define RLS policies for each role
  4. Add indexes on foreign keys and frequently-queried columns
  5. Update `platform/src/types/database.ts` with TypeScript interface
  6. Create migration: `supabase db pull` or manual SQL file in `migrations/`

**New Extension Feature:**
- **Location:** `extension/src/modules/[feature].js` or update `extension/src/background.js`
- **Process:**
  1. For new tracking type: Create module in `extension/src/modules/[name].js`
  2. Export event detection function
  3. Dispatch events to background worker via `chrome.runtime.sendMessage`
  4. Update `extension/src/background.js` to handle new message type
  5. Relay event to `/api/sessions` endpoint

---

## Special Directories

**`platform/.next/`:**
- Purpose: Next.js build output
- Generated: Yes (automatically by `next build`)
- Committed: No (in `.gitignore`)

**`extension/dist/`:**
- Purpose: Bundled extension code
- Generated: Yes (by webpack: `npm run build`)
- Committed: No (in `.gitignore`)

**`platform/test-results/`:**
- Purpose: Playwright test reports
- Generated: Yes (after running `npm run test`)
- Committed: No (in `.gitignore`)

**`platform/node_modules/` and `extension/node_modules/`:**
- Purpose: Installed dependencies
- Generated: Yes (by `npm install`)
- Committed: No (in `.gitignore`)

**`.planning/codebase/`:**
- Purpose: GSD codebase analysis documents (this directory)
- Contents: ARCHITECTURE.md, STRUCTURE.md, CONVENTIONS.md, TESTING.md, CONCERNS.md
- Committed: Yes (reference for future phases)

---

## Module Boundaries

**Clear Dependencies:**

```
Pages → Components → UI Primitives
                  ↓
   Pages → Hooks → Utilities

API Routes → Lib (Supabase, AI, Telegram, Stripe)
          ↓
     Database (Supabase)

Extension → Background Worker → API Routes
         → Content Script (DOM tracking)
```

**No Circular Dependencies:**
- Components don't import pages
- Lib doesn't import pages or components
- API routes don't import pages

**Example: Adding Session Analysis Feature:**

1. Create API route: `platform/src/app/api/sessions/[id]/analyze/route.ts`
2. Import `getAnalysisProvider()` from `@/lib/ai/provider`
3. Create component: `platform/src/components/session/AnalysisPanel.tsx`
4. Create page: `platform/src/app/(dashboard)/sessions/[id]/analysis/page.tsx`
5. Page imports component, component doesn't know about API

---

*Structure analysis: 2026-03-06*
