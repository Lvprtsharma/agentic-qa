// Browser capture for SecureBank: records the selectors and observed behavior
// that the UI automation depends on. Output: automation/capture/capture-output.json
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = 'https://qaplayground.com/bank';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'capture-output.json');
const ROUTES = [
  'dashboard', 'accounts', 'transfer', 'send-money', 'bill-pay', 'transactions',
  'apply-loan', 'notifications', 'profile', 'test-cases', 'forgot-password',
];

const result = { capturedAt: new Date().toISOString(), login: {}, pages: {}, consoleErrors: [] };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1680, height: 906 } });
const page = await context.newPage();
page.on('console', (m) => { if (m.type() === 'error') result.consoleErrors.push(m.text()); });

// Snapshot the interactive elements on the current page.
async function snapshot() {
  return page.evaluate(() => {
    const els = [...document.querySelectorAll('a, button, input, select, textarea, [role="combobox"], [role="radio"], [role="checkbox"], [role="alert"]')];
    return els.map((el) => ({
      tag: el.tagName.toLowerCase(),
      type: el.getAttribute('type'),
      role: el.getAttribute('role'),
      name: (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || '').trim().slice(0, 80),
      placeholder: el.getAttribute('placeholder'),
      href: el.getAttribute('href'),
      testId: el.getAttribute('data-testid'),
      id: el.id || null,
      disabled: el.disabled || false,
    })).filter((e) => e.name || e.placeholder || e.href || e.testId || e.type);
  });
}

// Login page: the published credential panel and the observable error banners.
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
result.login.title = await page.title();
result.login.elements = await snapshot();
result.login.url = page.url();

await page.getByRole('button', { name: /sign in/i }).click();
result.login.emptySubmitBanner = (await page.locator('body').innerText()).match(/Please enter your username\./)?.[0] ?? null;

await page.getByPlaceholder('Enter username').fill('standard_user');
await page.getByPlaceholder('Enter password').fill('wrong_pass');
await page.getByRole('button', { name: /sign in/i }).click();
await page.waitForTimeout(800);
result.login.wrongPasswordBanner = (await page.locator('body').innerText()).match(/The username or password you entered is incorrect\./)?.[0] ?? null;

// Successful sign-in.
await page.getByPlaceholder('Enter password').fill('bank_sauce');
await page.getByRole('button', { name: /sign in/i }).click();
await page.waitForURL(/\/bank\/dashboard/);
result.login.postLoginUrl = page.url();

// Authenticated pages.
for (const route of ROUTES) {
  if (route === 'forgot-password') continue; // redirects when signed in; captured separately below
  await page.goto(`${BASE}/${route}`, { waitUntil: 'networkidle' });
  result.pages[route] = {
    url: page.url(),
    title: await page.title(),
    headings: await page.locator('h1, h2, h3').allInnerTexts(),
    elements: await snapshot(),
  };
}

// Dashboard: total and recent transaction rows.
await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
result.pages.dashboard.summaryCards = await page.locator('body').innerText();

// Transactions: full page-1 row text and page-2 row count after paging.
await page.goto(`${BASE}/transactions`, { waitUntil: 'networkidle' });
result.pages.transactions.rowCountPage1 = await page.locator('table tbody tr').count();
result.pages.transactions.firstRow = await page.locator('table tbody tr').first().innerText();

// Notifications: badge and list count.
await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle' });
result.pages.notifications.itemCount = await page.locator('body').innerText();

// Logout button and post-logout redirect.
await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /logout/i }).click();
await page.waitForTimeout(800);
result.logoutLandingUrl = page.url();

// Forgot-password while signed out: is the page reachable?
await page.goto(`${BASE}/forgot-password`, { waitUntil: 'networkidle' });
result.forgotPasswordWhenSignedOut = { url: page.url(), heading: await page.locator('body').innerText().catch(() => '') };

// Protected route while signed out.
await page.goto(`${BASE}/accounts`, { waitUntil: 'networkidle' });
result.protectedRouteWhenSignedOut = { url: page.url() };

// Unknown route.
await page.goto(`${BASE}/does-not-exist`, { waitUntil: 'networkidle' });
result.unknownRoute = { url: page.url(), text: (await page.locator('body').innerText()).slice(0, 200) };

await browser.close();
writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(`Capture written to ${OUT}`);
