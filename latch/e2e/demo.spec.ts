import { test, expect } from '@playwright/test';

test('demo navigation works after hydration', async ({ page }) => {
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

  await page.goto('/demo');

  // Wait for React to hydrate by waiting for an interactive element
  await page.waitForFunction(() => {
    const el = document.querySelector('body > div');
    return el ? Object.keys(el).some(k => k.startsWith('__react')) : false;
  }, { timeout: 15000 });

  console.log('React hydrated!');

  // Verify dashboard is showing
  await expect(page.locator('h2:has-text("Welcome back")')).toBeVisible();

  // Click "2. Job Board" tab
  await page.click('button:has-text("2. Job Board")');
  await page.waitForTimeout(300);

  await page.screenshot({ path: '/tmp/demo-after-hydrated-click.png' });

  // Check if job board loaded
  const h2 = await page.locator('h2').first().textContent();
  console.log('h2 after click:', h2);

  await expect(page.locator('h2:has-text("JOB BOARD")')).toBeVisible({ timeout: 3000 });
  console.log('JOB BOARD is visible!');

  // Test Next button
  await page.click('button:has-text("Next")');
  await page.waitForTimeout(300);
  await page.screenshot({ path: '/tmp/demo-live-session.png' });

  // Test all 4 steps
  await page.click('button:has-text("4. AI Report")');
  await page.waitForTimeout(300);
  await expect(page.locator('h2:has-text("NHS Portal")')).toBeVisible({ timeout: 3000 });
  console.log('AI Report is visible!');

  await page.screenshot({ path: '/tmp/demo-report.png' });
});
