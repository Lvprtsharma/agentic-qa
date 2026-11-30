// Prints the SHAPE of the demo's localStorage state (key names and types only; secret values redacted).
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'state-shape.json');
const browser = await chromium.launch();
const page = await (await browser.newContext()).newPage();
await page.goto('https://qaplayground.com/bank/login', { waitUntil: 'networkidle' });
await page.getByTestId('login-username-input').fill('standard_user');
await page.getByTestId('login-password-input').fill('bank_sauce');
await page.getByTestId('login-submit-btn').click();
await page.waitForURL(/dashboard/);
const raw = await page.evaluate(() => localStorage.getItem('bank-app-v4'));
const SECRET = /pass|pin|secret|token/i;
const shape = (v, key = '') => {
  if (v === null || typeof v !== 'object') return SECRET.test(key) ? '<redacted>' : (typeof v === 'string' ? `string(${v.length})` : v);
  if (Array.isArray(v)) return { array: v.length, item: v.length ? shape(v[0], key) : null };
  return Object.fromEntries(Object.entries(v).map(([k, val]) => [k, shape(val, k)]));
};
const parsed = JSON.parse(raw);
const out = { topLevelKeys: Object.keys(parsed), state: shape(parsed.state) };
writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2).slice(0, 3500));
await browser.close();
