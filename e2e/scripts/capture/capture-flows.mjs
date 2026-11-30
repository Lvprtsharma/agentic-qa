// Flow probes for SecureBank: observes the behavior the UI scenarios assert on,
// without confirming any transfer, payment, password change or profile save.
// Output: automation/capture/flows-output.json
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = 'https://qaplayground.com/bank';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'flows-output.json');
const out = { capturedAt: new Date().toISOString() };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1680, height: 906 } });
const page = await context.newPage();

const bodyText = async () => (await page.locator('body').innerText()).replace(/\n{2,}/g, '\n');
const optionsOf = async (testId) => {
  if (await page.getByTestId(testId).isDisabled()) return ['(disabled)'];
  await page.getByTestId(testId).click();
  await page.waitForTimeout(300);
  const opts = await page.getByRole('option').allInnerTexts();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  return opts;
};

// Login and go to a page.
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
await page.getByTestId('login-username-input').fill('standard_user');
await page.getByTestId('login-password-input').fill('bank_sauce');
await page.getByTestId('login-submit-btn').click();
await page.waitForURL(/dashboard/);

// Transfer: empty review, then options, then a valid review (not confirmed).
await page.goto(`${BASE}/transfer`, { waitUntil: 'networkidle' });
out.transferEmptyReviewDisabled = await page.getByTestId('review-transfer-btn').isDisabled();
out.transferEmptySubmit = { url: page.url(), text: await bodyText() };

out.transferFromOptions = await optionsOf('transfer-from-select');

await page.getByTestId('transfer-from-select').click();
await page.getByRole('option', { name: /Everyday Checking/ }).click();
out.transferToOptionsAfterFrom = await optionsOf('transfer-to-select');
await page.getByTestId('transfer-to-select').click();
await page.getByRole('option', { name: /High-Yield Savings/ }).click();
await page.getByTestId('transfer-amount-input').fill('1.00');
await page.getByTestId('review-transfer-btn').click();
await page.waitForTimeout(800);
out.transferReview = { url: page.url(), text: await bodyText(), buttons: await page.getByRole('button').allInnerTexts() };
// Do not confirm. Leave the review by navigating away.

// Transfer: letters are rejected by the number input.
await page.goto(`${BASE}/transfer`, { waitUntil: 'networkidle' });
await page.getByTestId('transfer-amount-input').fill('');
await page.getByTestId('transfer-amount-input').pressSequentially('abc');
out.transferAmountAfterLetters = await page.getByTestId('transfer-amount-input').inputValue();

// Send Money: empty submit and payee options.
await page.goto(`${BASE}/send-money`, { waitUntil: 'networkidle' });
out.sendEmptyReviewDisabled = await page.getByTestId('review-send-btn').isDisabled();
out.sendEmptySubmit = { url: page.url(), text: await bodyText() };
out.payeeOptions = await optionsOf('payee-select');

// Bill Pay: empty submit and biller options.
await page.goto(`${BASE}/bill-pay`, { waitUntil: 'networkidle' });
out.billEmptyReviewDisabled = await page.getByTestId('review-bill-btn').isDisabled();
out.billEmptySubmit = { url: page.url(), text: await bodyText() };
await page.getByTestId('biller-search-input').click();
await page.waitForTimeout(300);
out.billerOptions = await page.getByRole('option').allInnerTexts();
await page.keyboard.press('Escape');

// Transactions: account options, type filter, search, empty state, pagination state.
await page.goto(`${BASE}/transactions`, { waitUntil: 'networkidle' });
out.txnAccountOptions = await optionsOf('all-txn-account-select');
out.txnPrevDisabledOnPage1 = await page.getByTestId('all-txn-pagination-prev').isDisabled();
out.txnTypeControl = await page.getByRole('combobox').allInnerTexts();
out.txnTypeTrigger = await page.getByText('Type', { exact: true }).count();

await page.getByTestId('all-txn-search-input').fill('zzzzqqq');
await page.waitForTimeout(600);
out.txnNoMatch = { text: await bodyText() };
await page.getByTestId('all-txn-search-input').fill('Uber');
await page.waitForTimeout(600);
out.txnSearchUber = { rows: await page.getByRole('table').locator('tbody tr').allInnerTexts() };
await page.getByTestId('all-txn-search-input').fill('');
await page.waitForTimeout(400);

// Notifications: count of unread items and badge.
await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle' });
out.notifMarkReadCount = await page.getByTestId('mark-read-btn').count();
out.notifHeading = (await bodyText()).match(/\d+ unread notifications?/)?.[0] ?? null;

// Profile: password mismatch message; Edit form fields (no save).
await page.goto(`${BASE}/profile`, { waitUntil: 'networkidle' });
await page.getByTestId('current-password-input').fill('bank_sauce');
await page.getByTestId('new-password-input').fill('NewPass123!');
await page.getByTestId('confirm-password-input').fill('Other123!');
await page.getByTestId('save-password-btn').click();
await page.waitForTimeout(600);
out.passwordMismatch = { text: await bodyText() };
await page.getByTestId('edit-profile-btn').click();
await page.waitForTimeout(400);
out.profileEditFields = await page.locator('input').evaluateAll((els) => els.map((e) => ({ name: e.name, id: e.id, type: e.type, value: e.value, testid: e.getAttribute('data-testid') })));
out.profileEditCancelVisible = await page.getByRole('button', { name: /cancel/i }).count();

// Sidebar active state on the current page.
await page.goto(`${BASE}/accounts`, { waitUntil: 'networkidle' });
out.activeNav = await page.getByTestId('sidebar-link-accounts').evaluate((el) => ({
  ariaCurrent: el.getAttribute('aria-current'),
  className: el.className,
}));
out.inactiveNav = await page.getByTestId('sidebar-link-dashboard').evaluate((el) => ({
  ariaCurrent: el.getAttribute('aria-current'),
  className: el.className,
}));

// Login page: which elements carry the credential panel text.
await context.clearCookies();
const anon = await context.newPage();
await anon.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
out.loginCredentialPanelVisible = (await anon.locator('body').innerText()).includes('bank_sauce');

await browser.close();
writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(`Flow probes written to ${OUT}`);
