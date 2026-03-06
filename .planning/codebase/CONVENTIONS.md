# Coding Conventions

**Analysis Date:** 2026-03-06

## Naming Patterns

**Files:**
- PascalCase for React components: `Button.tsx`, `Sidebar.tsx`, `SidebarProps`
- kebab-case for utility files and modules: `event-buffer.js`, `session-clock.js`, `live-session.tsx`
- kebab-case for page routes: `[id]/complete/route.ts`, `api/sessions/[id]/notes/route.ts`
- Descriptive names that indicate purpose: `voice-capture.js`, `face-tracker.js`, `feedback-overlay.js`

**Functions:**
- camelCase for all function names: `getProvider()`, `createClient()`, `handleLogout()`, `injectContentScript()`
- Verb-first pattern for action functions: `pushEvent()`, `flush()`, `startBuffering()`, `checkOverflow()`
- Helper functions prefixed with action verbs: `getSession()`, `setSession()`, `clearSession()`
- Async functions explicitly named with intention: `mockSupabaseAuth()`, `waitForHydration()`, `mockTelegramStatus()`

**Variables:**
- camelCase for all variable declarations: `offscreenCreated`, `lastFlushTime`, `sessionToken`, `activeSession`
- UPPER_SNAKE_CASE for constants: `MIN_FLUSH_INTERVAL_MS`, `FLUSH_INTERVAL_MS`, `MAX_BUFFER_SIZE`, `MOCK_USER_ID`
- Descriptive names indicating type/purpose: `durationSeconds`, `payAmount`, `sessionId`, `userRole`
- Prefixed state: `isActive()`, `isSupabaseConfigured()`, `collapsed` (boolean state)
- Buffer/array names: `buffers`, `payload`, `payload.session_events`, `payload.face_signals`

**Types:**
- PascalCase for interfaces: `ButtonProps`, `SidebarProps`, `AIProvider`, `AIMessage`, `AIResponse`, `ChatOptions`
- Descriptive type names: `BadgeVariant`, `ProviderType`, `SessionStatus`
- Exported type aliases: `type NextRequest`, `type NextResponse`, `type ButtonHTMLAttributes`

## Code Style

**Formatting:**
- ESLint with Next.js defaults: see `platform/.eslintrc.json`
- Extends `next/core-web-vitals` and `next/typescript` for strict type checking
- Tailwind CSS for all styling (dark theme primary)
- Prettier configuration not explicitly set (uses ESLint defaults)

**Linting:**
- Config: `platform/.eslintrc.json` (Next.js recommended + TypeScript)
- Run command: `npm run lint` from `/platform` (Next.js built-in)
- Strict mode enabled across TypeScript configuration
- No custom ESLint plugins beyond Next.js defaults

## Import Organization

**Order:**
1. Node.js/React imports: `import { useState } from "react"`, `import type { NextRequest }`
2. Next.js imports: `import Link from "next/link"`, `import { redirect } from "next/navigation"`
3. Third-party UI/utility libs: `import { createBrowserClient } from "@supabase/ssr"`, `import clsx from "clsx"`
4. Local lib imports: `import { createClient } from "@/lib/supabase/server"`
5. Local component imports: `import { Sidebar } from "@/components/layout/sidebar"`
6. Local utility imports: `import { cn } from "@/lib/utils"`

**Path Aliases:**
- `@/*` → `./src/*` (platform main alias)
- `@openscouter/shared/*` → `../packages/shared/src/*` (cross-package imports)

Example from `platform/src/components/layout/sidebar.tsx`:
```typescript
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { OpenScouterIcon } from "@/components/marketing/logo";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { testerNavItems, clientNavItems, adminItems } from "@/lib/nav-items";
```

## Error Handling

**Patterns:**
- Explicit null checks before use: `if (!user) redirect("/login")` (redirect on missing auth)
- Supabase error checking: `if (error) { const status = error.code === "23503" ? 404 : 500; return NextResponse.json(...) }`
- HTTP status mapping: FK violations (code 23503) → 404, other DB errors → 500
- NextResponse JSON returns with status codes: `NextResponse.json({ error: "message" }, { status: 401 })`
- Chrome extension error logging: `console.warn('Latch: message:', err.message)`, badge indication of failures
- Try-catch for critical paths with fallbacks: Content script injection wraps in try-catch, continues gracefully

Example from `platform/src/app/api/sessions/route.ts`:
```typescript
if (!session_id || !event_type) {
  return NextResponse.json(
    { error: "session_id and event_type required" },
    { status: 400 }
  );
}
```

Example from extension `background.js`:
```javascript
try {
  await chrome.scripting.executeScript({ target: { tabId }, files: [...] });
} catch (err) {
  console.warn('Latch: Content script injection failed:', err.message);
  chrome.action.setBadgeText({ text: '!' });
}
```

## Logging

**Framework:** `console` for all logging (no custom logger)

**Patterns:**
- `console.log()` for informational output: `console.log('React hydrated!')`
- `console.warn()` for warnings/non-fatal issues: `console.warn('Latch: Content script injection failed:', err.message)`
- Descriptive prefixes: `'PAGE ERROR:'`, `'Latch: message'`, `'h2 after click:'`
- Used sparingly in tests for debugging: `console.log('h2 after click:', h2)`
- Extension badge indication as fallback: `chrome.action.setBadgeText({ text: '!' })`

## Comments

**When to Comment:**
- JSDoc for public functions and complex logic
- Block comments (`// ---`) for section separation in long files
- Inline comments for non-obvious algorithm behavior
- Comment above state/config explaining purpose

**JSDoc/TSDoc:**
Used extensively for:
- Function parameters and return types (optional due to TypeScript)
- Complex abstractions and provider interfaces
- API endpoint documentation (what it does, request body, side effects)

Example from `platform/src/lib/ai/provider.ts`:
```typescript
/**
 * Get an AI provider by name, or the default for the current environment.
 *
 * Priority: FLock (hackathon) → Anthropic (production)
 */
export function getProvider(name?: ProviderType): AIProvider {
```

Example from extension `background.js`:
```javascript
/**
 * Latch Extension — Background Service Worker
 *
 * Manages session state, relays batched events from content script
 * to the OpenScouter platform API, handles screenshot capture,
 * and manages the offscreen document for audio recording.
 */
```

Section separators in large files:
```javascript
// --- Session Persistence Helpers ---
// --- Auth Header Helper ---
// --- Content Script Injection ---
```

## Function Design

**Size:**
- Prefer functions under 50 lines
- Utility helpers extracted into separate modules: `event-buffer.js`, `session-clock.js`
- API routes kept focused: one request type per file

**Parameters:**
- Use object parameters for functions with multiple arguments (destructuring)
- TypeScript types on all parameters in `.ts` files
- Default values: `role = "tester"`, `defaultModel = "claude-sonnet-4-6"`

**Return Values:**
- Next.js API routes: `NextResponse.json({ success: true }, { status })` with explicit status
- Async functions: return Promises with typed resolution
- Extension messaging: return objects with `{ success: boolean, ...data }`
- Void functions for side effects: `startBuffering()`, `stopBuffering()`

Example from `platform/src/app/api/sessions/[id]/complete/route.ts`:
```typescript
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // ... implementation
  return NextResponse.json({
    success: true,
    session_id: sessionId,
    status: "completed",
  });
}
```

## Module Design

**Exports:**
- Named exports for functions: `export function getProvider()`
- Re-exports of UI components: `export { Button, buttonVariants }`
- Default exports for layout/page components: `export default function DashboardLayout()`

**Barrel Files:**
- Used for UI component exports: `components/ui/index.ts` (not observed but pattern common)
- Import grouping in `lib/nav-items.ts`, `lib/utils.ts` for cross-file usage

Example barrel pattern from `platform/src/components/ui/button.tsx`:
```typescript
export { Button, buttonVariants };
```

---

*Convention analysis: 2026-03-06*
