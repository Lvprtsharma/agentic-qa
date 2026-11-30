# AGENTS.md

This repo is an AI-assisted QA workflow, not an application. It explores the SecureBank demo at https://qaplayground.com/bank/, writes scenario and strategy docs, generates Playwright tests in `e2e/`, and tracks coverage gaps in Jira. A Jira key such as `SB-123` can replace exploration as the test basis.

## Read before acting

- `.opencode/agents/qa-e2e.md` drives the app and Jira pipelines, including every approval stop; `.opencode/skills/*/SKILL.md` are the stage rules. `.claude/` mirrors both, so keep edits in sync.
- `CLAUDE.md` has the full stage/output table and conventions. `e2e/README.md` covers layers, tags and selectors.
- Root `README.md` is stale: it describes a JSON site map stage that no longer exists. Exploration produces `doc/securebank-exploration.md` in markdown only.

## Commands

From `e2e/` unless noted. Node 22.18 or newer is required by the Allure 3 CLI. One-time setup: `npm ci`, then `npx playwright install chromium`. Defaults in `e2e/.env.example` work without a `.env` file.

- `npm test`; suites: `npm run test:smoke`, `npm run test:sanity`, `npm run test:feature`, `npm run test:api`.
- One scenario: `npx playwright test --grep "LOGIN-001"`. One ticket: `npx playwright test --grep @SB-123`. One area: `npx playwright test tests/features/<area>/`.
- `npm run typecheck` and `npm run lint` (or `npx eslint <changed files>`) before running tests.
- `npx playwright test --project=setup`: run sign-in alone when every UI test fails before starting.
- Before any commit: `npx playwright test <new or changed specs> --repeat-each=3 --retries=0` must pass.
- Coverage from the repo root: `python3 .claude/skills/qa-coverage-gap/scripts/coverage_gap.py --project securebank` (Jira: `--project jira-<key> --title "Jira <KEY>"`). It reads `e2e/playwright-report/index.html`; no fresh run is needed.
- Evidence: `npx playwright show-trace <trace.zip>`, `npm run report`, `npm run test:allure` or `npm run allure:generate`.

## How a run works

- `playwright.config.ts` defines four projects: `setup` signs in once and saves `.auth/standard.json`; `ui` and `seed` depend on it; `api` uses the site origin with no browser session; `seed` opens the dashboard and asserts nothing. `workers: 1` and `fullyParallel: false` because app state is per browser context.
- `env/config.ts` is the only reader of `process.env`. It appends a trailing slash to the base URL, so page routes are relative (`'dashboard'`, not `'/dashboard'`).
- Specs import `test` and `expect` from `e2e/fixtures/index.ts`, never from `@playwright/test`. The available fixtures are `loginPage`, `forgotPasswordPage`, `dashboardPage` and `bankState`; there is no `sessionApi` fixture.
- App data lives in `localStorage` under `bank-app-v4`; the only real server call is the session check. Use `bankState` for client-side state.
- Dependencies point downward: specs use fixtures, fixtures use pages and APIs, pages use utils and test data. Keep locators and actions in `pages/`, data in `testData/`, assertions in the spec with web-first matchers.
- Titles are `<ID> [<TAG>] <title>`. Each test carries exactly one of `@smoke`, `@sanity`, `@feature`, a module tag, and `@api`, `@security`, `@mutating` or `@defect-check` where applicable.
- No selectors, `process.env`, `waitForTimeout` or dialogs in specs; use only users from `testData/users.ts`. `@defect-check` keeps the correct expectation under `test.fail(...)`. Never weaken an assertion, widen a matcher, add a skip or retry, or change an expected result to match the app.

## Workflow guardrails

- Human approval is required before posting scenarios or strategy, applying verification status changes, confirming a defect candidate, creating Jira gap tickets, and merging any heal pull request. Never auto-confirm a defect.
- `Explore first` and `Verify` scenarios are not automated until `qa-verify` has observed them in the live app; then re-run `qa-strategy` for the changed IDs. A Jira mismatch is a defect candidate, not a corrected expectation.
- Generate and heal one feature at a time: check new locators live, cap the fix loop at 3 attempts, then run the stability check. Commit and push only when green, from a branch; never commit to `main`, force-push, or merge. Stage only files this run changed. `qa-heal.yml` commits and opens its own draft PR, so skip those steps in CI.
- Jira writes happen only in `qa-scenarios`, `qa-generate-test` and `qa-coverage-gap`, only for project `SB` on `amantestlab16.atlassian.net`; `SAM1` is an example project. The MCP connector uses deprecated v1 (sunset 2027-03-01); migrate to `https://mcp.atlassian.com/v2/mcp`.
- Browsers: prefer `playwright-test` MCP with `planner_setup_page(project=seed, seedFile=seed/seed.spec.ts)`; `playwright` MCP is the isolated fallback (clear storage, then sign in). Do not run `npx playwright init-agents`: it overwrites `.mcp.json` and the customized planner. `browser-use` is disabled; Claude in Chrome only on request. CI has no MCP browser.
- No emoji anywhere: code, docs, skills, commits, pull requests or Jira text.
