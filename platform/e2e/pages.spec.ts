import { test, expect } from '@playwright/test';

// Public pages
test('landing page loads', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/OpenScouter|Latch/i);
  await expect(page.locator('body')).toBeVisible();
});

test('login page loads', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
});

test('register page loads', async ({ page }) => {
  await page.goto('/register');
  await expect(page.locator('input[type="email"]')).toBeVisible();
});

test('onboarding page loads', async ({ page }) => {
  await page.goto('/onboarding');
  await expect(page.locator('body')).toBeVisible();
});

// Dashboard pages (auth bypassed in dev)
test('dashboard loads', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.locator('body')).toBeVisible();
});

test('jobs list loads', async ({ page }) => {
  await page.goto('/jobs');
  await expect(page.locator('body')).toBeVisible();
});

test('sessions list loads', async ({ page }) => {
  await page.goto('/sessions');
  await expect(page.locator('body')).toBeVisible();
});

test('reports list loads', async ({ page }) => {
  await page.goto('/reports');
  await expect(page.locator('body')).toBeVisible();
});

test('settings page loads', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.locator('body')).toBeVisible();
});

// Admin pages
test('admin users page loads', async ({ page }) => {
  await page.goto('/admin/users');
  await expect(page.locator('body')).toBeVisible();
});

test('admin jobs page loads', async ({ page }) => {
  await page.goto('/admin/jobs');
  await expect(page.locator('body')).toBeVisible();
});

test('admin payouts page loads', async ({ page }) => {
  await page.goto('/admin/payouts');
  await expect(page.locator('body')).toBeVisible();
});

// Navigation
test('login page has link to register', async ({ page }) => {
  await page.goto('/login');
  const registerLink = page.locator('a[href*="register"]');
  await expect(registerLink).toBeVisible();
});

test('register page has link to login', async ({ page }) => {
  await page.goto('/register');
  const loginLink = page.locator('a[href*="login"]');
  await expect(loginLink).toBeVisible();
});
