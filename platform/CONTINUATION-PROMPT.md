# OpenScouter — Continuation Prompt for New Context Window

Paste everything below this line into a new Claude Code conversation.

---

## Context

I'm building OpenScouter, a B2B accessibility testing platform (Next.js 14 App Router + TypeScript + Tailwind CSS + Supabase). The codebase is at `/Users/nicolaraimondo/OpenScouter VS Code/OpenScouter/latch/`.

The B2B client portal flows (Flows A-F from the attached PDF) are fully implemented and the build passes. Now I need to implement the **Tester Platform flows** (PDF Part 2, Flows A-G) and the **cross-product shared flows** (PDF Part 4-5).

Attached is the same PDF: `OpenScouter-User-Flows-Journey-Maps.pdf` — refer to Part 2 (pages 4-15), Part 4 (page 25), and Part 5 (page 26).

## What Already Exists (DO NOT recreate)

### Existing Tester Routes (working):
- `/register` — Unified signup with tester/client role toggle, password, email, full name, client fields (company name, job title), personal email warning
- `/login` — Email + password login (basic, no OAuth, no "remember me", no forgot password)
- `/onboarding` — 3-step tester onboarding: Step 1 = ND categories multi-select + age range + bio, Step 2 = assistive tech, Step 3 = age + bio. Also has separate 2-step client onboarding path.
- `/dashboard` — Role-aware: tester view shows Open Jobs, My Sessions, Reports stats + recent activity
- `/jobs` — Job board for testers (browse available work)
- `/jobs/[id]` — Job detail page
- `/sessions` — Tester sessions list
- `/sessions/[id]` — Session detail
- `/session/[id]/live` — Full live session interface with: resizable 4-panel layout, screen recording controls, TaskPanel with progress tracking, LatchGuide AI chat, SessionNotes with Supabase realtime, mic mute toggle, recording timer
- `/reports` — Reports list (role-aware for client/tester)
- `/reports/[id]` — Report detail with executive summary, action tracker, export buttons
- `/settings` — Profile settings page (basic: email, full name, tester profile display)
- `/demo` — Interactive 4-step demo walkthrough

### Existing Components (working):
- `src/components/ui/calm-mode-toggle.tsx` — Toggles `data-calm="true"`, localStorage persistence, Ctrl/Cmd+Shift+C shortcut
- `src/components/layout/topbar.tsx` — Has Search button, Bell icon (placeholder), CalmModeToggle, User avatar
- `src/components/layout/sidebar.tsx` — Role-aware nav (testerNavItems / clientNavItems / adminItems)
- `src/components/layout/app-shell.tsx` — Dashboard wrapper (sidebar + topbar + children)
- `src/components/session/` — resizable.tsx, session-video.tsx, task-panel.tsx, latch-guide.tsx, session-notes.tsx
- `src/components/ui/` — button, card, input, badge, avatar, textarea, select, progress-steps, empty-state, label, dialog, accordion, separator, skeleton, switch, tabs
- `src/lib/mock-data.ts` — Mock data for B2B screens (MOCK_TESTS, MOCK_REPORTS_B2B, MOCK_TEAM, MOCK_INVOICES, MOCK_PLAN, MOCK_ND_PROFILES, FOCUS_AREAS)
- `src/types/database.ts` — Full types including Profile, TesterProfile, Job, Session, Report, UserJourney, Organization, TestCommission, etc.
- `src/lib/utils.ts` — cn(), formatDate(), formatDuration(), getInitials(), humanize(), getScoreColor(), formatCurrency(), all *_VARIANT maps

### Existing B2B Routes (fully implemented, do not touch):
- `/tests`, `/tests/new`, `/tests/[id]` — B2B test management
- `/settings/layout.tsx` — Tab navigation (Profile/Team/Billing)
- `/settings/team` — Team management
- `/settings/billing` — Billing & plans

## What's MISSING — Implement These

### Priority 1: Tester Registration Enhancements (PDF Flow A, pages 5-7)

**A. Update `/register` page:**
- Add password show/hide toggle
- Add password strength indicator bar (visual, red→yellow→green based on length/complexity)
- Add "I am 18 or older" required checkbox — CTA disabled until checked
- Add "Continue with Google" OAuth button above the form (Supabase Google OAuth)
- Keep existing role toggle and client fields

**B. Create `/verify-email` page** (new route under `(auth)`):
- Content: "Check your inbox. We sent a verification link to [email]."
- "Didn't get it? Resend" link (greyed out for 60s after sending)
- "Wrong email? Change it" link back to register
- After register, redirect here instead of directly to `/onboarding`

**C. Enhance `/onboarding` tester path** to match PDF spec (3-tab flow):
- Tab 1 "About You": Display name, Country dropdown, Devices available (multi-select: Desktop/Laptop/Tablet/Phone), Availability slider (1-20 hrs/week)
- Tab 2 "Your Brain": Keep existing ND categories. Add: Self-description (300 char textarea), Diagnostic status (optional radio: Formally diagnosed / Self-identified / Awaiting assessment / Prefer not to say)
- Tab 3 "Your Preferences": Font size slider (Small/Default/Large/Extra Large with live preview), Colour theme (Light/Dark/High contrast), Reduce animations toggle, Notification preferences multi-select
- "Skip for now" link that goes to dashboard with persistent incomplete-profile banner
- Tabs should be completable in any order. Save on "Save and go to dashboard" (minimum: 1 ND identity selected)

### Priority 2: Pre-Session & Post-Session Flows (PDF Flows D+E, pages 11-13)

**D. Create `/session/[id]/brief` page** (Pre-Test Briefing):
- Briefing card: restates test task, duration, what's recorded, how to pause/stop
- Equipment check: auto-check mic permission + screen recording permission (green ticks)
- Reminder: "There are no right or wrong answers. Just use the website normally and say what you notice."
- CTA: "I understand, let's start" → launches `/session/[id]/live`
- Edge cases: mic denied (warning, proceed without), screen recording denied (block, show fix instructions), test URL unreachable (error message)

**E. Create `/session/[id]/feedback` page** (Post-Test):
- 3-question single-page flow with progress dots:
  - Q1: "How was that experience?" — 5-point emoji scale
  - Q2: "Anything you want to flag?" — optional textarea
  - Q3: "Would you do this test again?" — Yes/No toggle
- "Skip feedback" link allowed
- On submit → Completion confirmation screen: teal checkmark, "Test complete. Nice work. Payment is processing — usually arrives within 3 working days.", earnings amount, "Back to dashboard" CTA

### Priority 3: Tester Earnings Dashboard (PDF Flow F, page 14)

**F. Create `/earnings` page** (under `(dashboard)` group):
- Summary card: "Total earned: £475 | Pending: £50 | Next payment: Friday 7 March"
- Transaction history table: Date | Test name | Amount | Status (Paid/Pending/Processing)
- "Change payment method" link
- Empty state: "Your earnings will appear here after your first test."
- Add "Earnings" link to tester sidebar nav (between Reports and Settings, using `Wallet` or `PoundSterling` icon from lucide-react)
- Use mock data — create MOCK_EARNINGS array in mock-data.ts

### Priority 4: Tester Profile Editor Enhancement (PDF Flow G, page 15)

**G. Enhance `/settings` page for testers:**
- Match the 3-tab structure from onboarding (About You / Your Brain / Your Preferences), populated with saved data
- All fields editable, auto-save on blur
- Add "Danger zone" section at bottom: red-bordered card with "Delete account" (requires typing DELETE) and "Download my data" button (placeholder)

### Priority 5: Cross-Product Flows (PDF Part 4, page 25)

**H. Create `/forgot-password` page** (under `(auth)`):
- Email input → sends Supabase password reset email
- Success: "Check your email for a reset link."
- Add "Forgot password?" link to `/login` page

**I. Create `/reset-password` page** (under `(auth)`):
- New password + confirm password inputs
- Supabase `updateUser({ password })` after auth callback

**J. Add "Remember me" checkbox** to `/login`

**K. Error pages:**
- Create `src/app/not-found.tsx` — "We couldn't find that page." + "Go to dashboard" link
- Create `src/app/error.tsx` — "Something went wrong on our end." + "Try again" button
- Follow Part 5 error design rules: never blame user, always offer recovery, icon + text + colour

### Priority 6: Live Session Enhancements (PDF Flow D2, pages 11-12)

**L. Enhance `/session/[id]/live` page with missing features:**
- Think-aloud prompt: every 90s, fade in "What are you noticing right now?" (dismisses on click or after 10s, can be turned off)
- "Take a Break" button: pauses recording, shows break overlay "Take as long as you need. Your progress is saved." with Resume/End buttons
- Flag button: "Something felt off here" — creates timestamped marker
- Step stuck detection: after 3 min on same step, show "Having trouble? You can skip this step." prompt
- 45+ minute prompt: "You've been testing for 45 minutes. Want to take a break?"

## Implementation Notes

- Use mock data for all new pages (no real DB queries needed yet)
- Follow existing patterns: server components by default, "use client" only when needed
- Use existing UI components (Card, Button, Input, Badge, etc.)
- Keep consistent with dark theme design system
- Run `npx next build` after each phase to verify
- Node.js setup: `export NVM_DIR="$HOME/.nvm" && [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"`
- Working directory: `/Users/nicolaraimondo/OpenScouter VS Code/OpenScouter/latch/`

## Suggested Execution Order

1. **Phase A** (Priorities 5K+5H+5I): Error pages + forgot/reset password (quick wins, 3 new files)
2. **Phase B** (Priority 1A+1B): Register enhancements + verify-email page
3. **Phase C** (Priority 1C): Onboarding 3-tab enhancement for testers
4. **Phase D** (Priority 2D+2E): Pre-session briefing + post-session feedback
5. **Phase E** (Priority 3F): Earnings dashboard + sidebar link + mock data
6. **Phase F** (Priority 4G): Settings page enhancement for testers
7. **Phase G** (Priority 6L): Live session enhancements (think-aloud, breaks, flags)
8. **Build verification**: `npx next build` must pass clean

Work through the phases sequentially. Use parallel agents for independent files within each phase. After each phase, verify the build passes before moving to the next.
