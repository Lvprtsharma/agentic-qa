// Third probe: completes one $1.00 transfer on the demo app (Review -> Confirm),
// then records the post-confirm state, and reads the profile edit-mode controls
// without saving. Output: automation/capture/probe3-output.json
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = 'https://qaplayground.com/bank';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'probe3-output.json');
const out = { capturedAt: new Date().toISOString() };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1680, height: 906 } });
const page = await context.newPage();
const bodyText = async () => (await page.locator('body').innerText()).replace(/\n{2,}/g, '\n');
const tail = (t, n = 10) => (t || '').split('\n').filter((l) => l.trim()).slice(-n);

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
await page.getByTestId('login-username-input').fill('standard_user');
await page.getByTestId('login-password-input').fill('bank_sauce');
await page.getByTestId('login-submit-btn').click();
await page.waitForURL(/dashboard/);

// Balance before.
await page.goto(`${BASE}/accounts`, { waitUntil: 'networkidle' });
out.accountsBefore = await page.getByRole('table').locator('tbody tr').allInnerTexts();

// Transfer $1.00 Everyday Checking -> High-Yield Savings with a memo.
await page.goto(`${BASE}/transfer`, { waitUntil: 'networkidle' });
await page.getByTestId('transfer-from-select').click();
await page.getByRole('option', { name: /Everyday Checking/ }).click();
await page.getByTestId('transfer-to-select').click();
await page.getByRole('option', { name: /High-Yield Savings/ }).click();
await page.getByTestId('transfer-amount-input').fill('1.00');
await page.getByRole('textbox', { name: /Rent|vacation|optional/i }).fill('probe memo');
await page.getByTestId('review-transfer-btn').click();
await page.waitForTimeout(600);
out.reviewUrl = page.url();
out.reviewButtons = await page.getByRole('button').allInnerTexts();
await page.getByRole('button', { name: 'Confirm Transfer' }).click();
await page.waitForTimeout(1200);
out.afterConfirmUrl = page.url();
out.afterConfirmText = tail(await bodyText(), 12);

// Balance after.
await page.goto(`${BASE}/accounts`, { waitUntil: 'networkidle' });
out.accountsAfter = await page.getByRole('table').locator('tbody tr').allInnerTexts();

// New transaction on the transactions page (first row) and notifications.
await page.goto(`${BASE}/transactions`, { waitUntil: 'networkidle' });
out.txnFirstRowAfter = await page.getByRole('table').locator('tbody tr').first().innerText();
await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle' });
out.notifTitlesAfter = (await bodyText()).match(/Transfer Completed|Transfer Failed|probe memo/g) ?? [];

// Profile edit mode: list the controls, do not save; cancel.
await page.goto(`${BASE}/profile`, { waitUntil: 'networkidle' });
await page.getByTestId('edit-profile-btn').click();
await page.waitForTimeout(400);
out.profileEditButtons = await page.getByRole('button').allInnerTexts();
const cancel = page.getByRole('button', { name: /^cancel$/i }).first();
if (await cancel.count()) await cancel.click();

await browser.close();
writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(`Probe 3 written to ${OUT}`);
