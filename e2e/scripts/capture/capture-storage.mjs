// Checks where the demo keeps session and account state: cookies, localStorage, sessionStorage.
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
await page.goto('https://qaplayground.com/bank/login', { waitUntil: 'networkidle' });
await page.getByTestId('login-username-input').fill('standard_user');
await page.getByTestId('login-password-input').fill('bank_sauce');
await page.getByTestId('login-submit-btn').click();
await page.waitForURL(/dashboard/);
const cookies = (await context.cookies()).map((c) => ({ name: c.name, httpOnly: c.httpOnly, secure: c.secure, sameSite: c.sameSite, domain: c.domain }));
const storage = await page.evaluate(() => ({
  local: Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k).slice(0, 120)])),
  session: Object.keys(sessionStorage),
}));
const session = await page.evaluate(async () => (await fetch('/api/auth/get-session')).status);
console.log(JSON.stringify({ cookies, storage, sessionStatus: session }, null, 2));
await browser.close();
