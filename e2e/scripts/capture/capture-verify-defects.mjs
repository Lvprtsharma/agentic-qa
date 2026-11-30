// Checks the rendered text behind the defect-check tests and the forgot-password heading.
import { chromium } from '@playwright/test';

const BASE = 'https://qaplayground.com/bank';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1680, height: 906 } })).newPage();
await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
await page.getByTestId('login-username-input').fill('standard_user');
await page.getByTestId('login-password-input').fill('bank_sauce');
await page.getByTestId('login-submit-btn').click();
await page.waitForURL(/dashboard/);

await page.waitForTimeout(1500);
const dash = await page.locator('body').innerText();
console.log('DASH cards:', JSON.stringify(dash.split('\n').filter((l) => /Net Change|Income|Expenses|Total Net Worth/.test(l))));
console.log('DASH card values sequence:', JSON.stringify(dash.match(/(Net Change|Income|Expenses)\s+[+-]?\$[\d,.]+/g)));

await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const notif = await page.locator('body').innerText();
console.log('NOTIF has low balance text:', notif.includes('dropped below $500'), '| lines with Low:', JSON.stringify(notif.split('\n').filter((l) => /Low|below|balance/i.test(l))));

await page.goto(`${BASE}/profile`, { waitUntil: 'networkidle' });
await page.getByTestId('current-password-input').fill('bank_sauce');
await page.getByTestId('new-password-input').fill('NewPass123!');
await page.getByTestId('confirm-password-input').fill('Other123!');
await page.getByTestId('save-password-btn').click();
await page.waitForTimeout(1000);
const prof = await page.locator('body').innerText();
console.log('PROF match-ish lines:', JSON.stringify(prof.split('\n').filter((l) => /match|mismatch|updated|success|error|invalid|password/i.test(l))));

const anon = await (await browser.newContext()).newPage();
await anon.goto(`${BASE}/forgot-password`, { waitUntil: 'networkidle' });
console.log('FP headings:', JSON.stringify(await anon.getByRole('heading').allInnerTexts()), '| text has Reset:', (await anon.locator('body').innerText()).includes('Reset your password'));
await browser.close();
