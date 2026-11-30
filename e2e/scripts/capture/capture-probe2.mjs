// Second probe: empty-submit messages, transaction type filter, password mismatch
// feedback, login credential panel, and the stale login banner. Nothing is confirmed.
// Output: automation/capture/probe2-output.json
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = 'https://qaplayground.com/bank';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'probe2-output.json');
const out = { capturedAt: new Date().toISOString() };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1680, height: 906 } });
const page = await context.newPage();
const bodyText = async () => (await page.locator('body').innerText()).replace(/\n{2,}/g, '\n');
const tail = (t, n = 12) => (t || '').split('\n').filter((l) => l.trim()).slice(-n);

// Login panel and stale-banner probe (anonymous).
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
out.loginPanelHasPassword = (await bodyText()).includes('bank_sauce');
out.loginCopyPasswordButtons = await page.getByRole('button', { name: /Copy password/ }).count();
await page.getByTestId('login-submit-btn').click();
await page.waitForTimeout(500);
out.loginEmptyBanner = (await bodyText()).match(/Please enter your username\./)?.[0] ?? null;
await page.getByTestId('login-username-input').fill('standard_user');
await page.getByTestId('login-password-input').fill('wrong_pass');
await page.getByTestId('login-submit-btn').click();
await page.waitForTimeout(800);
out.loginAfterFixBanner = {
  stillUsernameMessage: (await bodyText()).includes('Please enter your username.'),
  incorrectMessage: (await bodyText()).includes('The username or password you entered is incorrect.'),
};

// Sign in for authenticated probes.
await page.getByTestId('login-password-input').fill('bank_sauce');
await page.getByTestId('login-submit-btn').click();
await page.waitForURL(/dashboard/);

// Empty submits (clicked, so messages are captured).
await page.goto(`${BASE}/transfer`, { waitUntil: 'networkidle' });
await page.getByTestId('review-transfer-btn').click();
await page.waitForTimeout(600);
out.transferEmptyText = tail(await bodyText());
out.transferEmptyUrl = page.url();

await page.goto(`${BASE}/send-money`, { waitUntil: 'networkidle' });
await page.getByTestId('review-send-btn').click();
await page.waitForTimeout(600);
out.sendEmptyText = tail(await bodyText());
out.sendEmptyUrl = page.url();

await page.goto(`${BASE}/bill-pay`, { waitUntil: 'networkidle' });
await page.getByTestId('review-bill-btn').click();
await page.waitForTimeout(600);
out.billEmptyText = tail(await bodyText());
out.billEmptyUrl = page.url();

// Transaction type filter controls.
await page.goto(`${BASE}/transactions`, { waitUntil: 'networkidle' });
out.txnTypeButtons = await page.getByRole('button').allInnerTexts();
out.txnCreditsAmounts = null;
const credits = page.getByRole('button', { name: /^Credits$/ });
if (await credits.count()) {
  await credits.first().click();
  await page.waitForTimeout(500);
  out.txnCreditsAmounts = await page.getByRole('table').locator('tbody tr').evaluateAll((rows) => rows.map((r) => r.innerText.split('\t').pop()));
}

// Password mismatch: is the save button disabled, and is any error shown?
await page.goto(`${BASE}/profile`, { waitUntil: 'networkidle' });
await page.getByTestId('current-password-input').fill('bank_sauce');
await page.getByTestId('new-password-input').fill('NewPass123!');
await page.getByTestId('confirm-password-input').fill('Other123!');
out.saveDisabledOnMismatch = await page.getByTestId('save-password-btn').isDisabled();
await page.getByTestId('save-password-btn').click({ force: true });
await page.waitForTimeout(600);
out.mismatchAfterSaveText = tail(await bodyText(), 6);
out.mismatchUrl = page.url();

await browser.close();
writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(`Probe 2 written to ${OUT}`);
