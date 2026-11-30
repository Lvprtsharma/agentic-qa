// Records XHR/fetch traffic while signed in, so the API layer can use real endpoints.
// Output: scripts/capture/network-output.json (credentials are not written; bodies are truncated).
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = 'https://qaplayground.com/bank';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'network-output.json');
const calls = [];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1680, height: 906 } });
const page = await context.newPage();

page.on('response', async (res) => {
  const req = res.request();
  if (!['xhr', 'fetch'].includes(req.resourceType())) return;
  let body = null;
  try { body = (await res.text()).slice(0, 300); } catch { body = null; }
  calls.push({
    method: req.method(),
    url: res.url().replace('https://qaplayground.com', ''),
    status: res.status(),
    requestBody: req.postData() ? req.postData().slice(0, 200).replace(/"password"\s*:\s*"[^"]*"/, '"password":"<redacted>"') : null,
    responseSample: body,
  });
});

await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
await page.getByTestId('login-username-input').fill('standard_user');
await page.getByTestId('login-password-input').fill('bank_sauce');
await page.getByTestId('login-submit-btn').click();
await page.waitForURL(/dashboard/);
await page.waitForLoadState('networkidle');
for (const route of ['accounts', 'transactions', 'notifications', 'profile', 'apply-loan', 'transfer']) {
  await page.goto(`${BASE}/${route}`, { waitUntil: 'networkidle' });
}
await browser.close();
writeFileSync(OUT, JSON.stringify(calls, null, 2));
console.log(`${calls.length} API calls recorded in ${OUT}`);
