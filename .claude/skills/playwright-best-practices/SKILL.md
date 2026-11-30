---
name: playwright-best-practices
description: Playwright E2E test automation standards — locator strategy, assertion patterns, test structure, POM, API mocking, auth patterns, wait strategies, and anti-patterns. Use when writing, reviewing, or debugging Playwright tests.
---

# Playwright Test Automation Best Practices for SecureBank

## Overview
This document defines the testing standards, patterns, and best practices for writing Playwright E2E tests in the SecureBank project. The app under test is the SecureBank demo at https://qaplayground.com/bank/. All test automation agents and code reviewers MUST follow these guidelines.

The framework is Playwright + TypeScript and lives in `e2e/`. Follow the existing layers (`fixtures/`, `pages/`, `api/`, `testData/`, `utils/`, `env/`) rather than writing ad-hoc helpers in specs.

---

## 1. Project Test Setup

### Config Reference (`e2e/playwright.config.ts`)
- **Test directory**: `./tests`; feature specs live in `tests/features/<area>/`
- **Base URL**: `https://qaplayground.com/bank/` (from `env/config.ts`, overridable with `BASE_URL`)
- **Timeout**: 60s per test, 10s per assertion
- **Browser**: Chromium only (Desktop Chrome), viewport 1680x906
- **Projects**:
  - `setup`: `auth/auth.setup.ts` signs in once and saves `.auth/standard.json`
  - `ui`: browser specs under `features/` (excluding `features/api/`), start from the saved session
  - `api`: `features/api/*.spec.ts`, request-level, no browser session
- **Parallel execution**: Disabled (`fullyParallel: false`, `workers: 1`). The demo's state is per browser context, so tests run one at a time.
- **Retries**: 1 in CI, 0 locally
- **Reporters**: list, HTML (`playwright-report/`), JUnit (`test-results/junit.xml`)
- **Screenshots**: Only on failure. **Video** and **trace**: retained on failure.

### File Naming Convention
- Spec files: `tests/features/<area>/<feature-name>.spec.ts`, kebab-case: `transfer.spec.ts`, `account-maintenance.spec.ts`, `session.api.spec.ts`
- Group related tests with `test.describe()`; use nested describes for context (e.g., `'signed out'`) and `test.use({ storageState: ... })` to set the starting state
- Specs import `test` and `expect` from `fixtures/`, never from `@playwright/test`

### Test Title and Tag Convention
Every title carries a scenario ID and a legend tag, and suite tags are set with the `tag` option:
```typescript
test('LOGIN-001 [POS] Sign in with standard_user lands on the dashboard',
  { tag: ['@smoke', '@login'] },
  async ({ page, loginPage, dashboardPage }) => { /* ... */ });
```
- Scenario ID: `<AREA>-<NNN>` matching the scenarios document
- Legend tag: `[POS]`, `[NEG]`, `[EDGE]`, `[SEC]`, `[API]`, ...
- Suite tag: `@smoke`, `@sanity`, or `@feature` (run with `npm run test:smoke`, `test:sanity`, `test:feature`)
- Area tag: `@login`, `@transfer`, `@security`, ...

### Defect-Check Tests
A test that documents a known defect uses `@defect-check` and `test.fail(...)`, so it passes while the defect exists and fails once the defect is fixed:
```typescript
test('SEC-012 [SEC] Test credentials are not shown on the public sign-in page',
  { tag: ['@sanity', '@security', '@login', '@defect-check'] },
  async ({ page, loginPage }) => {
    test.fail(true, 'Defect candidate SEC-012: the login page lists working passwords in plain text');
    await loginPage.goto();
    await expect(page.locator('body')).not.toContainText(USERS.standard.password);
  });
```
Always pass a reason string that names the scenario ID.

---

## 2. Locator Strategy (Priority Order)

Always choose locators in this priority order for reliability and readability:

### Priority 1: data-testid (Most Preferred)
SecureBank exposes `data-testid` on most controls. Use them first.
```typescript
this.username = page.getByTestId('login-username-input');
this.submit   = page.getByTestId('login-submit-btn');
this.errorBanner = page.getByTestId('login-error-banner');
```
Use for: Any element that has a `data-testid`. If a control has none, ask for one to be added or record it in the exploration notes.

### Priority 2: Accessibility Roles
```typescript
page.getByRole('button', { name: /^(Show|Hide) password$/ });
page.getByRole('link', { name: 'Forgot password?' });
```
Use for: Links, buttons, headings, and tables without a test ID.

### Priority 3: Labels and Placeholders
```typescript
page.getByLabel('Password');
page.getByPlaceholder('Enter amount');
```
Use for: Form inputs that have an associated label or placeholder.

### Priority 4: Element IDs
```typescript
page.locator('#login-btn');
```
Use for: Elements with explicit, stable IDs only when no `data-testid` or role exists. Prefer `getByTestId` over raw IDs.

### Priority 5: CSS Classes (Last Resort)
Use only when no better locator exists. Classes can change with styling.

### NEVER Use
- XPath selectors (fragile, hard to read)
- Complex CSS chains (`.parent > .child:nth-child(3)`)
- Index-based selectors without filtering (`.nth(2)`) unless the order is the behavior under test

### Locators Live in Page Classes
Locators are declared as `readonly` properties in the page class constructor. Specs never call `page.getByTestId(...)` directly for app controls. Shared pieces (the app shell, table, dialogs) go in `pages/components/`.

---

## 3. Page Object Model (POM)

Page classes extend `BasePage` (`pages/base/BasePage.ts`), hold locators and actions only, and are exposed through the fixtures.

```typescript
// pages/LoginPage.ts
export class LoginPage extends BasePage {
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(page: Page) {
    super(page);
    this.username = page.getByTestId('login-username-input');
    this.password = page.getByTestId('login-password-input');
    this.submit   = page.getByTestId('login-submit-btn');
  }

  async goto(): Promise<void> {
    await this.open(ROUTES.login);
    await expect(this.submit).toBeVisible();
  }

  async signIn(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}
```

```typescript
// In a spec: fixtures inject the page objects
test('LOGIN-001 ...', { tag: [...] }, async ({ page, loginPage, dashboardPage }) => {
  await loginPage.signIn(USERS.standard.username, USERS.standard.password);
  await expect(page).toHaveURL(/\/dashboard$/);
});
```

**POM Rules:**
- One page class per page; shared UI goes in `pages/components/`
- Store locators as `readonly` class properties in the constructor
- Methods represent user actions, not low-level steps
- Keep assertions in test files, not in page objects. Exception: `goto()` may wait for a readiness element.
- Register every new page class in `fixtures/index.ts`; do not instantiate page classes inside specs
- Route constants come from `testData/` (`ROUTES.login`), not from string literals in pages

---

## 4. Filtering and Scoping Patterns

```typescript
// Scope to a row or card, then act inside it
const row = page.getByRole('row').filter({ hasText: accountName });
await row.getByRole('link').click();
```
Filter by text with `filter({ hasText })` and scope actions to the parent locator. Keep filtering logic in the page object when it is reused. Shared table reads belong in `pages/components/DataTable.ts` (for example, `rowTexts()`).

---

## 5. Assertion Patterns

### Visibility and Text
```typescript
await expect(loginPage.errorBanner).toBeVisible();
await expect(page.getByText(MESSAGES.incorrectCredentials)).toBeVisible();
await expect(page.getByText(MESSAGES.emptyUsername)).toHaveCount(0);
await expect(dashboardPage.greeting).toContainText('Welcome back, Alex');
```

### URL Assertions
```typescript
await expect(page).toHaveURL(/\/dashboard$/);
await expect(page).toHaveURL(/\/login$/);
```

### Attributes
```typescript
await expect(loginPage.password).toHaveAttribute('type', 'password');
await expect(loginPage.forgotPasswordLink).toHaveAttribute('href', '/bank/forgot-password');
```

### Balances: Use the Bank State, Not the Scraped UI
Balances are exact because each context starts from the seed session. Read them from `localStorage` through `BankStateApi` (fixture `bankState`) instead of parsing formatted text:
```typescript
const from = SEED.accounts[0].name; // 'Everyday Checking'
const before = await bankState.balances(USERS.standard.username);
// ... perform transfer ...
const after = await bankState.balances(USERS.standard.username);
expect(after[from]).toBe(before[from] - 250);
```
Format money through `utils/money.ts` when a UI value must be compared.

### Custom Timeouts (Slow Operations Only)
```typescript
await expect(page.getByText('Back to Dashboard')).toBeVisible({ timeout: 15_000 }); // named slow step: <why>
```
The default assertion timeout is 10s. Only raise it for a named, slow operation, and say why in a comment.

---

## 6. Test Structure Patterns

### Standard Spec Structure
```typescript
import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import { MESSAGES } from '../../../testData';
import { USERS } from '../../../testData/users';

test.describe('Login', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('LOGIN-002 [NEG] Submitting with both fields empty shows the username message',
    { tag: ['@smoke', '@login'] },
    async ({ page, loginPage }) => {
      await loginPage.submit.click();
      await expect(page.getByText(MESSAGES.emptyUsername)).toBeVisible();
      await expect(page).toHaveURL(/\/login$/);
    });
});
```

### Starting State
- Browser specs in `ui` start signed in from `.auth/standard.json`
- Tests that must start signed out set `test.use({ storageState: EMPTY_STORAGE_STATE })`
- Do not sign in inside a test that is not testing sign-in; rely on the saved session

### Multi-Step Test with Comments
Use `// -- Step N: Description --` blocks to separate logical steps:
```typescript
test('TRANSFER-005 [POS] ...', { tag: [...] }, async ({ page, transferPage, bankState }) => {
  // -- Step 1: Record balances --
  const before = await bankState.balances(USERS.standard.username);

  // -- Step 2: Choose accounts and review the transfer --
  await transferPage.open();
  await transferPage.chooseFrom(SEED.accounts[0].name);
  await transferPage.chooseTo(SEED.accounts[1].name);

  // -- Step 3: Verify the review step --
  await expect(transferPage.review).toBeVisible();
  // ... assertions on balances after confirming ...
});
```

---

## 7. API Access and Mocking

### Only One Server Endpoint
SecureBank keeps its data in the browser (`localStorage`, key `bank-app-v4`). Its only server call is the session check, `GET /api/auth/get-session`. Use the wrappers in `api/`:
- `SessionApi` (fixture `sessionApi`) for the session endpoint, in `features/api/` specs
- `BankStateApi` (fixture `bankState`) for reading the bank data in UI specs

Do not add new `request` calls in UI specs. Put them in an `api/` class.

### When to Mock
- Testing UI behavior for specific data states that the seed cannot produce
- Testing error and empty states that need a failing response
- Use `page.route` only for the session endpoint; do not mock the bank data, which lives in the browser

### Pattern
```typescript
await page.route('**/api/auth/get-session', (route) =>
  route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
);
```
Put mock payloads in `testData/` as typed constants, not inline in the spec.

---

## 8. Test Data and Users

Users and seeded values live in `testData/` and `env/config.ts`. Do not hardcode them in specs.

| User | Purpose |
|------|---------|
| `standard_user` (`USERS.standard`) | Primary tester, signed in via the setup project (display name "Alex") |
| `standard_user` + wrong password (`USERS.wrongPassword`) | Negative sign-in |
| `locked_user` (`USERS.locked`) | Locked account behavior |
| `frozen_user` (`USERS.frozen`) | Frozen account behavior |
| `overdraft_user` (`USERS.overdraft`) | Overdraft behavior |

Credentials can be overridden with `STANDARD_USERNAME` and `STANDARD_PASSWORD` in `.env`. Defaults are the public demo accounts.

### Unique Test Data
Because the demo's state is per context, prefer seeded values (`SEED`) for balances and accounts. Generate unique data only when a test creates new records (for example, a new account name):
```typescript
const accountName = `Test Account ${Date.now()}`;
```

---

## 9. Wait Strategies

### DO: Use auto-waiting with expect
```typescript
await expect(page.getByText(MESSAGES.incorrectCredentials)).toBeVisible();  // Auto-waits
```

### DO: Wait for the page's readiness element in `goto()`
```typescript
await this.open(ROUTES.login);
await expect(this.submit).toBeVisible();
```

### DON'T: Use arbitrary sleeps
```typescript
// BAD - Never do this
await page.waitForTimeout(2000);
```

### Exception: Timed UI (spinners, debounces)
A fixed wait is allowed only when the behavior is a known duration. It must carry a comment that justifies it:
```typescript
// OK: <element> is specified to show for about 5s; assert its visible window
await expect(spinner).toBeVisible();
await expect(spinner).not.toBeVisible({ timeout: 6000 });
```
A sleep without a justifying comment fails code review (see `qa-code-review`).

---

## 10. Debugging Tips

### Run Commands (from `e2e/`)
```bash
npm run test:smoke                       # one suite: @smoke, @sanity, or @feature
npx playwright test --grep "LOGIN-001"   # one scenario by its ID
npx playwright test --ui                 # UI mode
npm run report                           # open the last HTML report
npm run typecheck && npm run lint        # static checks
```

### Console Logging in Tests
Use logging sparingly and only in debugging. Remove it before committing.
```typescript
console.log(`Seats before: ${before}, after: ${after}`);
```

### Probe Selectors and Values
Use the Playwright MCP browser first. It runs the same engine as the suite, with an isolated profile at the suite's viewport (see `.mcp.json`):

- `browser_snapshot`: roles, accessible names and visible text, to choose a role locator.
- `browser_evaluate` with `() => [...document.querySelectorAll('[data-testid]')].map(e => e.getAttribute('data-testid'))`: the test IDs on the page.
- `browser_evaluate` with `() => document.querySelectorAll('[data-testid="<id>"]').length`: confirm a locator matches exactly one element.
- `browser_network_requests` and `browser_console_messages`: requests and errors an action causes.

Inside this repository, prefer the `playwright-test` server: `planner_setup_page` with the `seed` project starts the browser from the saved session, `browser_generate_locator` returns the recommended locator for a snapshot element, and `test_debug` pauses a failing test at its failing line.

`qa-explore`, `qa-app-mapping`, `qa-verify`, `qa-generate-test` (Step 2b) and `qa-heal` use these. Use `scripts/capture/` only for repeatable probes that need a script. Those scripts are not part of the suite and must not be imported by specs.

---

## 11. Anti-Patterns to Avoid

| Anti-Pattern | Why It's Bad | Do Instead |
|-------------|-------------|-----------|
| `page.waitForTimeout(N)` | Flaky, wastes time | `expect().toBeVisible()` or a readiness element |
| `page.locator('div > span:nth-child(2)')` | Fragile CSS path | Use `data-testid` |
| `import { test } from '@playwright/test'` in a spec | Skips fixture wiring | Import from `fixtures/` |
| Scraping balances from formatted UI text | Breaks on formatting changes | Read via `BankStateApi` |
| Hardcoded credentials or balances in specs | Drifts from `testData/` and `env/` | Use `USERS` and `SEED` constants |
| Locators or `page.getByTestId` calls in specs | Breaks the layer boundary | Put them in the page class |
| `test.only()` left in code | Skips other tests in CI | Remove before commit |
| `test.fail()` without a reason or scenario ID | Hides the defect | Name the scenario ID and defect in the reason string |
| No assertions after action | Test passes but proves nothing | Always assert outcomes |
| Shared state between tests | Order-dependent failures | Each test starts from its own state |
| Testing implementation details | Breaks on refactor | Test user-visible behavior |
