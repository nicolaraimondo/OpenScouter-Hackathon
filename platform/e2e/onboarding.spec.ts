import { test, expect, Page } from "@playwright/test";

// ─── Helpers ────────────────────────────────────────────────────────

const MOCK_USER_ID = "e2e-test-user-00000000-0000-0000-0000-000000000001";

/** Intercept Supabase auth to return a mock user with the given role. */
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
          company_name: role === "client" ? "Test Corp" : undefined,
          ...extra,
        },
        app_metadata: {},
        aud: "authenticated",
        created_at: new Date().toISOString(),
      }),
    })
  );

  // Mock getSession() — Supabase calls GET /auth/v1/token?grant_type=refresh_token
  await page.route("**/auth/v1/token**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        access_token: "mock-access-token",
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "mock-refresh-token",
        user: {
          id: MOCK_USER_ID,
          email: `e2e-${role}@openscouter.test`,
          user_metadata: {
            role,
            full_name: role === "client" ? "Test Client" : "Test Tester",
            company_name: role === "client" ? "Test Corp" : undefined,
            ...extra,
          },
        },
      }),
    })
  );
}

/** Mock the tester_profiles query to simulate Telegram connection status. */
async function mockTelegramStatus(page: Page, connected: boolean) {
  await page.route("**/rest/v1/tester_profiles**", (route) => {
    const url = route.request().url();
    // SELECT queries (polling for telegram status)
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
    // INSERT / UPDATE (saving profile)
    if (
      route.request().method() === "POST" ||
      route.request().method() === "PATCH"
    ) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{ user_id: MOCK_USER_ID }]),
      });
    }
    return route.continue();
  });
}

/** Mock organization + org_members creation for client onboarding. */
async function mockOrgCreation(page: Page) {
  await page.route("**/rest/v1/organizations**", (route) => {
    if (route.request().method() === "POST") {
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: "mock-org-id" }),
      });
    }
    return route.continue();
  });

  await page.route("**/rest/v1/org_members**", (route) => {
    if (route.request().method() === "POST") {
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: "mock-member-id" }),
      });
    }
    return route.continue();
  });
}

// Wait for React hydration
async function waitForHydration(page: Page) {
  await page.waitForFunction(
    () => {
      const el = document.querySelector("body > div");
      return el ? Object.keys(el).some((k) => k.startsWith("__react")) : false;
    },
    { timeout: 10000 }
  );
}

// ════════════════════════════════════════════════════════════════════
// CLIENT ONBOARDING
// ════════════════════════════════════════════════════════════════════

test.describe("Client Onboarding", () => {
  test.beforeEach(async ({ page }) => {
    await mockSupabaseAuth(page, "client");
    await mockOrgCreation(page);
    await page.goto("/onboarding");
    await waitForHydration(page);
  });

  test("shows step 1: Company Details", async ({ page }) => {
    await expect(page.locator("h1:has-text('Company Details')")).toBeVisible();
    await expect(page.locator("#companyWebsite")).toBeVisible();
    await expect(page.locator("#industry")).toBeVisible();
    await expect(page.locator("#companySize")).toBeVisible();
    await expect(page.locator("#primaryGoal")).toBeVisible();
    await expect(page.locator("#teamSize")).toBeVisible();
  });

  test("Continue button disabled when fields are empty", async ({ page }) => {
    const continueBtn = page.locator("button:has-text('Continue')");
    await expect(continueBtn).toBeDisabled();
  });

  test("can fill step 1 and advance to step 2", async ({ page }) => {
    // Fill all required fields
    await page.fill("#companyWebsite", "https://testcorp.com");
    await page.selectOption("#industry", "Technology");
    await page.selectOption("#companySize", "11-50");
    await page.selectOption("#primaryGoal", "Both");
    await page.selectOption("#teamSize", "2-5");

    // Continue should now be enabled
    const continueBtn = page.locator("button:has-text('Continue')");
    await expect(continueBtn).toBeEnabled();
    await continueBtn.click();

    // Step 2 should now be visible
    await expect(
      page.locator("h1:has-text('User Journeys')")
    ).toBeVisible();
  });

  test("step 2: can add and fill a journey", async ({ page }) => {
    // Complete step 1 first
    await page.fill("#companyWebsite", "https://testcorp.com");
    await page.selectOption("#industry", "Technology");
    await page.selectOption("#companySize", "11-50");
    await page.selectOption("#primaryGoal", "Both");
    await page.selectOption("#teamSize", "2-5");
    await page.click("button:has-text('Continue')");

    // Should see Journey 1
    await expect(page.locator("text=Journey 1")).toBeVisible();

    // Fill journey title and URL
    await page.fill(
      'input[placeholder="e.g. Checkout flow"]',
      "Homepage navigation"
    );
    await page.fill(
      'input[placeholder*="yoursite.com"]',
      "https://testcorp.com"
    );

    // Launch Dashboard should now be enabled
    const launchBtn = page.locator("button:has-text('Launch Dashboard')");
    await expect(launchBtn).toBeEnabled();
  });

  test("step 2: can add a second journey", async ({ page }) => {
    // Complete step 1
    await page.fill("#companyWebsite", "https://testcorp.com");
    await page.selectOption("#industry", "Technology");
    await page.selectOption("#companySize", "11-50");
    await page.selectOption("#primaryGoal", "Both");
    await page.selectOption("#teamSize", "2-5");
    await page.click("button:has-text('Continue')");

    // Add another journey
    await page.click("button:has-text('Add another journey')");
    await expect(page.locator("text=Journey 2")).toBeVisible();
  });

  test("step 2: Back button returns to step 1", async ({ page }) => {
    // Complete step 1
    await page.fill("#companyWebsite", "https://testcorp.com");
    await page.selectOption("#industry", "Technology");
    await page.selectOption("#companySize", "11-50");
    await page.selectOption("#primaryGoal", "Both");
    await page.selectOption("#teamSize", "2-5");
    await page.click("button:has-text('Continue')");

    // Click Back
    await page.click("button:has-text('Back')");
    await expect(page.locator("h1:has-text('Company Details')")).toBeVisible();

    // Values should be preserved
    await expect(page.locator("#companyWebsite")).toHaveValue(
      "https://testcorp.com"
    );
  });

  test("full flow: step 1 → step 2 → submit", async ({ page }) => {
    // Step 1
    await page.fill("#companyWebsite", "https://testcorp.com");
    await page.selectOption("#industry", "Technology");
    await page.selectOption("#companySize", "11-50");
    await page.selectOption("#primaryGoal", "Both");
    await page.selectOption("#teamSize", "2-5");
    await page.click("button:has-text('Continue')");

    // Step 2
    await page.fill(
      'input[placeholder="e.g. Checkout flow"]',
      "Checkout flow"
    );
    await page.fill(
      'input[placeholder*="yoursite.com"]',
      "https://testcorp.com/checkout"
    );

    // Submit
    await page.click("button:has-text('Launch Dashboard')");

    // Should show loading state
    await expect(
      page.locator("button:has-text('Setting up...')")
    ).toBeVisible();

    // Should redirect to dashboard
    await page.waitForURL("**/dashboard**", { timeout: 10000 });
  });
});

// ════════════════════════════════════════════════════════════════════
// TESTER ONBOARDING
// ════════════════════════════════════════════════════════════════════

test.describe("Tester Onboarding", () => {
  test.beforeEach(async ({ page }) => {
    await mockSupabaseAuth(page, "tester");
    await mockTelegramStatus(page, false);
    await page.goto("/onboarding");
    await waitForHydration(page);
  });

  test("shows 3-tab layout with About You active", async ({ page }) => {
    await expect(page.locator("button:has-text('About You')")).toBeVisible();
    await expect(page.locator("button:has-text('Your Brain')")).toBeVisible();
    await expect(
      page.locator("button:has-text('Your Preferences')")
    ).toBeVisible();

    // About You tab is active — display name field visible
    await expect(page.locator("#displayName")).toBeVisible();
  });

  test("shows progress bar", async ({ page }) => {
    await expect(page.locator("text=Profile")).toBeVisible();
    await expect(page.locator("text=% complete")).toBeVisible();
  });

  test("About You: can fill display name and select devices", async ({
    page,
  }) => {
    await page.fill("#displayName", "TestUser");
    await expect(page.locator("#displayName")).toHaveValue("TestUser");

    // Select a device
    await page.click("button:has-text('Laptop')");
    // Button should now have primary styling (selected state)
    await expect(page.locator("button:has-text('Laptop')")).toHaveClass(
      /border-primary/
    );
  });

  test("About You: can select country", async ({ page }) => {
    await page.selectOption("#country", "United Kingdom");
    await expect(page.locator("#country")).toHaveValue("United Kingdom");
  });

  test("About You: shows Telegram connection section", async ({ page }) => {
    await expect(page.locator("text=Connect Telegram")).toBeVisible();
    await expect(
      page.locator("text=Telegram is required to receive job offers")
    ).toBeVisible();
    await expect(
      page.locator("a:has-text('Open Telegram to connect')")
    ).toBeVisible();
  });

  test("can switch to Your Brain tab", async ({ page }) => {
    await page.click("button:has-text('Your Brain')");

    // ND options should be visible
    await expect(
      page.locator("button:has-text('ADHD — Inattentive')")
    ).toBeVisible();
    await expect(page.locator("button:has-text('Dyslexia')")).toBeVisible();
    await expect(page.locator("button:has-text('Autism')")).toBeVisible();
  });

  test("Your Brain: can select ND categories", async ({ page }) => {
    await page.click("button:has-text('Your Brain')");

    // Select ADHD
    await page.click("button:has-text('ADHD — Inattentive')");
    await expect(
      page.locator("button:has-text('ADHD — Inattentive')")
    ).toHaveClass(/border-primary/);

    // Select Dyslexia
    await page.click("button:has-text('Dyslexia')");
    await expect(page.locator("button:has-text('Dyslexia')")).toHaveClass(
      /border-primary/
    );
  });

  test("Your Brain: can toggle ND category off", async ({ page }) => {
    await page.click("button:has-text('Your Brain')");

    // Select then deselect
    await page.click("button:has-text('Autism')");
    await expect(page.locator("button:has-text('Autism')")).toHaveClass(
      /border-primary/
    );

    await page.click("button:has-text('Autism')");
    await expect(page.locator("button:has-text('Autism')")).not.toHaveClass(
      /border-primary/
    );
  });

  test("Your Brain: can fill self-description with character limit", async ({
    page,
  }) => {
    await page.click("button:has-text('Your Brain')");
    await page.fill("#selfDescription", "I experience the web differently");
    await expect(page.locator("text=/\\d+\\/300/")).toBeVisible();
  });

  test("Your Brain: can select diagnostic status", async ({ page }) => {
    await page.click("button:has-text('Your Brain')");

    await page.click("button:has-text('Self-identified')");
    await expect(
      page.locator("button:has-text('Self-identified')")
    ).toHaveClass(/border-primary/);
  });

  test("can switch to Your Preferences tab", async ({ page }) => {
    await page.click("button:has-text('Your Preferences')");

    // Font size options
    await expect(page.locator("button:has-text('Default')")).toBeVisible();
    await expect(page.locator("button:has-text('Large')")).toBeVisible();

    // Theme options
    await expect(page.locator("button:has-text('Light')")).toBeVisible();
    await expect(page.locator("button:has-text('Dark')")).toBeVisible();
    await expect(
      page.locator("button:has-text('High contrast')")
    ).toBeVisible();
  });

  test("Your Preferences: can change font size", async ({ page }) => {
    await page.click("button:has-text('Your Preferences')");
    await page.click("button:has-text('Large')");
    await expect(page.locator("button:has-text('Large')")).toHaveClass(
      /border-primary/
    );
  });

  test("Your Preferences: reduce animations toggle works", async ({
    page,
  }) => {
    await page.click("button:has-text('Your Preferences')");

    const toggle = page.locator('[role="switch"]');
    await expect(toggle).toBeVisible();
    // Default is on (reduceAnimations = true)
    await expect(toggle).toHaveAttribute("aria-checked", "true");

    // Click to toggle off
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  test("submit button disabled without ND selection", async ({ page }) => {
    const saveBtn = page.locator(
      "button:has-text('Save and go to dashboard')"
    );
    await expect(saveBtn).toBeDisabled();
    await expect(
      page.locator("text=Select at least one neurodivergent identity")
    ).toBeVisible();
  });

  test("submit button disabled without Telegram even with ND selected", async ({
    page,
  }) => {
    // Select an ND category
    await page.click("button:has-text('Your Brain')");
    await page.click("button:has-text('ADHD — Inattentive')");

    // Submit should still be disabled (no Telegram)
    const saveBtn = page.locator(
      "button:has-text('Save and go to dashboard')"
    );
    await expect(saveBtn).toBeDisabled();
    await expect(
      page.locator("text=Connect Telegram")
    ).toBeVisible();
  });

  test("no skip button exists", async ({ page }) => {
    // The skip button was removed — verify it's gone
    await expect(
      page.locator("button:has-text('Skip for now')")
    ).not.toBeVisible();
    await expect(page.locator("text=I'll do this later")).not.toBeVisible();
  });
});

// ════════════════════════════════════════════════════════════════════
// TESTER ONBOARDING — FULL FLOW (with Telegram connected)
// ════════════════════════════════════════════════════════════════════

test.describe("Tester Onboarding — Full Flow", () => {
  test("complete tester onboarding with Telegram connected", async ({
    page,
  }) => {
    await mockSupabaseAuth(page, "tester");
    await mockTelegramStatus(page, true);
    await page.goto("/onboarding");
    await waitForHydration(page);

    // Tab 1: About You — Telegram should show connected
    await expect(page.locator("text=Telegram connected")).toBeVisible();

    // Fill display name
    await page.fill("#displayName", "E2E Tester");

    // Select devices
    await page.click("button:has-text('Laptop')");
    await page.click("button:has-text('Phone')");

    // Tab 2: Your Brain
    await page.click("button:has-text('Your Brain')");
    await page.click("button:has-text('ADHD — Combined')");
    await page.click("button:has-text('Dyslexia')");
    await page.fill("#selfDescription", "I find UX issues fast");

    // Tab 3: Preferences
    await page.click("button:has-text('Your Preferences')");
    await page.click("button:has-text('Large')");
    await page.click("button:has-text('High contrast')");

    // Submit should now be enabled
    const saveBtn = page.locator(
      "button:has-text('Save and go to dashboard')"
    );
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    // Should show loading and redirect
    await expect(
      page.locator("button:has-text('Setting up...')")
    ).toBeVisible();
    await page.waitForURL("**/dashboard**", { timeout: 10000 });
  });
});

// ════════════════════════════════════════════════════════════════════
// REGISTRATION → ONBOARDING NAVIGATION
// ════════════════════════════════════════════════════════════════════

test.describe("Registration Page — Role Selection", () => {
  test("register page shows role selector", async ({ page }) => {
    await page.goto("/register");
    await expect(page.locator("text=I want to test websites")).toBeVisible();
    await expect(
      page.locator("text=I need accessibility testing")
    ).toBeVisible();
  });

  test("selecting tester role shows age confirmation", async ({ page }) => {
    await page.goto("/register");
    // Click tester role
    await page.click("text=I want to test websites");
    await expect(page.locator("text=I am 18 years or older")).toBeVisible();
  });

  test("selecting client role shows company fields", async ({ page }) => {
    await page.goto("/register");
    // Click client role
    await page.click("text=I need accessibility testing");
    await expect(page.locator("#companyName")).toBeVisible();
    await expect(page.locator("#jobTitle")).toBeVisible();
  });

  test("tester create account disabled without age confirmation", async ({
    page,
  }) => {
    await page.goto("/register");
    await page.click("text=I want to test websites");

    // Fill form but don't check age
    await page.fill("#fullName", "Test User");
    await page.fill("#email", "test@example.com");
    await page.fill("#password", "TestPassword123!");

    const createBtn = page.locator("button:has-text('Create account')");
    await expect(createBtn).toBeDisabled();
  });
});
