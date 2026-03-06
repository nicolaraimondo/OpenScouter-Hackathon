# Testing Patterns

**Analysis Date:** 2026-03-06

## Test Framework

**Runner:**
- Playwright v1.58.2
- Config: `platform/playwright.config.ts`

**Assertion Library:**
- Playwright built-in assertions: `expect(locator).toBeVisible()`, `expect(locator).toHaveValue()`

**Run Commands:**
```bash
npm run test              # Run all Playwright tests (from /platform)
npm run test:ui           # Watch mode with UI
```

From `platform/package.json`:
```json
"test": "npx playwright test",
"test:ui": "npx playwright test --ui"
```

## Test File Organization

**Location:**
- E2E tests co-located in `platform/e2e/` directory
- Separate from source code (not in `src/`)

**Naming:**
- kebab-case with `.spec.ts` suffix: `onboarding.spec.ts`, `demo.spec.ts`, `pages.spec.ts`

**Structure:**
```
platform/
├── e2e/
│   ├── onboarding.spec.ts
│   ├── demo.spec.ts
│   └── pages.spec.ts
└── playwright.config.ts
```

## Test Structure

**Suite Organization:**

Tests use `test.describe()` for grouping related tests, with hierarchical naming:

```typescript
// From platform/e2e/onboarding.spec.ts

test.describe("Client Onboarding", () => {
  test.beforeEach(async ({ page }) => {
    await mockSupabaseAuth(page, "client");
    await mockOrgCreation(page);
    await page.goto("/onboarding");
    await waitForHydration(page);
  });

  test("shows step 1: Company Details", async ({ page }) => {
    await expect(page.locator("h1:has-text('Company Details')")).toBeVisible();
    // ... more assertions
  });

  test("can fill step 1 and advance to step 2", async ({ page }) => {
    // ... test implementation
  });
});
```

**Patterns:**

1. **Setup/Teardown:**
   - `test.beforeEach()` for common pre-test setup (mocking, navigation, hydration)
   - Mock functions grouped at top of file for reusability
   - Called from `beforeEach` or at start of multi-step tests

2. **Assertions:**
   - Playwright locators with semantic selectors: `page.locator("h1:has-text('...')")`, `page.locator("#id")`
   - Multiple assertions per test acceptable if testing single user journey
   - Timeout control: `{ timeout: 10000 }` for slow operations

3. **Navigation:**
   - Direct `page.goto(url)` at start of tests
   - `page.waitForURL()` to verify redirects: `await page.waitForURL("**/dashboard**", { timeout: 10000 })`

Example from `onboarding.spec.ts`:
```typescript
test.beforeEach(async ({ page }) => {
  await mockSupabaseAuth(page, "client");
  await mockOrgCreation(page);
  await page.goto("/onboarding");
  await waitForHydration(page);
});
```

## Mocking

**Framework:** Playwright route interception (`page.route()`)

**Patterns:**

Mock functions intercept HTTP requests and return controlled responses:

```typescript
async function mockSupabaseAuth(
  page: Page,
  role: "tester" | "client",
  extra: Record<string, string> = {}
) {
  // Mock getUser() — Supabase calls GET /auth/v1/user
  await page.route("**/auth/v1/user", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: MOCK_USER_ID,
        email: `e2e-${role}@openscouter.test`,
        user_metadata: {
          role,
          full_name: role === "client" ? "Test Client" : "Test Tester",
          ...extra,
        },
        aud: "authenticated",
        created_at: new Date().toISOString(),
      }),
    })
  );
}
```

**What to Mock:**
- External API calls (Supabase auth, REST endpoints)
- Database operations (SELECT, INSERT, UPDATE)
- Provider services (Telegram status, organization creation)

**What NOT to Mock:**
- Frontend component rendering
- DOM interactions
- User input (use `page.fill()`, `page.click()`, etc.)
- Navigation within app

Example of mocking multiple methods for same endpoint:

```typescript
async function mockTelegramStatus(page: Page, connected: boolean) {
  await page.route("**/rest/v1/tester_profiles**", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          connected
            ? { telegram_chat_id: "123456789" }
            : null
        ),
      });
    }
    if (route.request().method() === "POST" || route.request().method() === "PATCH") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ user_id: MOCK_USER_ID }]),
      });
    }
    return route.continue();
  });
}
```

## Fixtures and Factories

**Test Data:**

Hardcoded constants at top of test file:

```typescript
const MOCK_USER_ID = "e2e-test-user-00000000-0000-0000-0000-000000000001";
```

Mock helper functions generate test data on demand:

```typescript
async function mockSupabaseAuth(
  page: Page,
  role: "tester" | "client",
  extra: Record<string, string> = {}
)
```

Allows customization: `await mockSupabaseAuth(page, "client", { company_name: "Test Corp" })`

**Location:**
- Mocks defined at top of each spec file, before test suites
- Not centralized (each test file is self-contained)
- Reusable mock functions called across multiple `test.describe()` blocks

Pattern from `onboarding.spec.ts`:
```typescript
// ─── Helpers ────────────────────────────────────────────────────────

const MOCK_USER_ID = "e2e-test-user-00000000-0000-0000-0000-000000000001";

async function mockSupabaseAuth(page: Page, role: "tester" | "client", ...) { ... }
async function mockTelegramStatus(page: Page, connected: boolean) { ... }
async function mockOrgCreation(page: Page) { ... }
async function waitForHydration(page: Page) { ... }

// ════════════════════════════════════════════════════════════════════
// CLIENT ONBOARDING
// ════════════════════════════════════════════════════════════════════

test.describe("Client Onboarding", () => { ... });
```

## Coverage

**Requirements:** No enforced coverage target

**View Coverage:**
- Not configured (Jest/Vitest not used)
- Playwright is E2E only; coverage is implicit in journey tests

## Test Types

**Unit Tests:**
- Not automated (no Jest/Vitest configured)
- Manual/developer testing only
- Focus is on integration/E2E

**Integration Tests:**
- Playwright tests serve as integration tests
- Mock external services (Supabase), test frontend + API interaction
- Example: `onboarding.spec.ts` tests full user journey through registration → form filling → redirect

**E2E Tests:**
- Primary test type: Playwright E2E tests in `platform/e2e/`
- Test live app with mocked external services
- Scope: Full user journeys (client onboarding, tester registration, session flow)
- Framework: Playwright v1.58.2

Example scope from `platform/e2e/onboarding.spec.ts`:
- Client onboarding: company details → user journeys → dashboard
- Tester onboarding: about you → brain profile → preferences
- Registration role selection
- Form validation and button state

## Common Patterns

**Async Testing:**

All tests are async. Use `async ({ page })` parameter:

```typescript
test("shows step 1: Company Details", async ({ page }) => {
  await expect(page.locator("h1:has-text('Company Details')")).toBeVisible();
});
```

Playwright handles async/await automatically. No need for `done` callbacks or explicit promise handling.

**Error Testing:**

Not explicitly shown in current tests. Pattern would be:

```typescript
test("API error returns correct status", async ({ page }) => {
  // Mock failed request
  await page.route("**/api/endpoint", (route) =>
    route.fulfill({ status: 500, body: JSON.stringify({ error: "Server error" }) })
  );

  // Trigger error condition
  await page.click("button");

  // Assert error state
  await expect(page.locator("text=Error")).toBeVisible();
});
```

**Hydration Testing:**

Custom helper to wait for React hydration before testing interactions:

```typescript
async function waitForHydration(page: Page) {
  await page.waitForFunction(
    () => {
      const el = document.querySelector("body > div");
      return el ? Object.keys(el).some((k) => k.startsWith("__react")) : false;
    },
    { timeout: 10000 }
  );
}
```

Used in `beforeEach` to ensure Next.js app is interactive:

```typescript
test.beforeEach(async ({ page }) => {
  await mockSupabaseAuth(page, "client");
  await page.goto("/onboarding");
  await waitForHydration(page);
});
```

**Page Navigation Testing:**

Tests verify multi-step flows:

```typescript
test("full flow: step 1 → step 2 → submit", async ({ page }) => {
  // Step 1
  await page.fill("#companyWebsite", "https://testcorp.com");
  await page.click("button:has-text('Continue')");

  // Step 2
  await page.fill('input[placeholder="e.g. Checkout flow"]', "Checkout flow");

  // Submit
  await page.click("button:has-text('Launch Dashboard')");

  // Verify redirect
  await page.waitForURL("**/dashboard**", { timeout: 10000 });
});
```

**Disabled State Testing:**

Verify buttons disabled until form valid:

```typescript
test("Continue button disabled when fields are empty", async ({ page }) => {
  const continueBtn = page.locator("button:has-text('Continue')");
  await expect(continueBtn).toBeDisabled();
});

test("can fill step 1 and advance to step 2", async ({ page }) => {
  // Fill all required fields...

  const continueBtn = page.locator("button:has-text('Continue')");
  await expect(continueBtn).toBeEnabled();
  await continueBtn.click();
});
```

## Configuration Details

**Playwright Config:** `platform/playwright.config.ts`

```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 15000,
  use: {
    baseURL: 'http://localhost:3001',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    port: 3001,
    reuseExistingServer: true,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
});
```

**Key Settings:**
- Test directory: `./e2e` (relative to platform root)
- Test timeout: 15 seconds per test
- Base URL: `http://localhost:3001` (local dev server)
- Screenshots: Only captured on test failure
- Web server: Starts `npm run dev` automatically, reuses if already running
- Browser: Chromium only (no multi-browser testing)

---

*Testing analysis: 2026-03-06*
