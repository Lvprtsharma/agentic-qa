# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This is an AI-assisted QA workflow. It explores a web application, designs test scenarios, selects which scenarios to automate, writes Playwright tests, reviews them, runs them, repairs failures, and tracks coverage gaps.

The application under test is the SecureBank demo at https://qaplayground.com/bank/. This repository contains no application code.

A Jira ticket key (for example `SB-123`) can replace exploration as the test basis. Its acceptance criteria then drive the scenarios.

## Repository layout

- `.claude/skills/`: one skill per workflow stage (see below).
- `.claude/agents/qa-e2e.md`: the `qa-e2e` agent. It runs the stages in order, or the Jira branch when a ticket key is given.
- `.claude/agents/playwright-test-planner.md`: the Playwright test planner, customized for Jira requirement analysis. It runs the `qa-app-mapping` skill. The stock Playwright generator and healer agents are not installed (see Browser).
- `doc/`: stage outputs. Files are named by source (see Naming).
- `e2e/`: the Playwright + TypeScript package, with its own `package.json`, config and README.
- `.github/workflows/`: `e2e.yml` (test runs) and `qa-heal.yml` (automated repair).
- `.mcp.json`: MCP servers `playwright`, `playwright-test`, `jira` (Atlassian) and `github`.

## Workflow stages and skills

| Stage | Skill | Output |
|---|---|---|
| Explore the app | `qa-explore` | `doc/securebank-exploration.md`, with Test IDs, Network, Client storage and Console sections. Markdown only; no JSON site map is produced. |
| Read a Jira ticket | `qa-jira-ticket` | `doc/jira-<KEY>-context.md` |
| Map the ticket onto the app | `qa-app-mapping` (`playwright-test-planner` agent) | `doc/jira-<key>-app-mapping.md` |
| Write scenarios | `qa-scenarios` | `doc/<source>-test-scenarios.md` |
| Choose a strategy | `qa-strategy` | `doc/<source>-test-strategy.md` |
| Verify expected results | `qa-verify` | `doc/<source>-verification-YYYY-MM-DD-HHMM.md`, then approved status updates in the scenarios file |
| Generate and run tests | `qa-generate-test` | Spec in `e2e/tests/features/<area>/`, locators in `e2e/pages/` |
| Review code | `qa-code-review` | Findings, reported only |
| Heal failing tests | `qa-heal` | `doc/<source>-heal-YYYY-MM-DD-HHMM.md` |
| Check coverage | `qa-coverage-gap` | `doc/<source>-coverage-gap-YYYY-MM-DD-HHMM.md`, Jira gap tickets |

Naming: `<source>` is `securebank` for the app, or `jira-<key>` for a ticket, with the key in lowercase in file names.

Approval stops: a human approves the scenarios, the strategy, the verification status changes, every defect candidate, every heal pull request, and any Jira gap tickets before they are created. Never confirm a defect automatically.

`Verify` scenarios are not automated until `qa-verify` has observed them in the live app. `qa-strategy` marks them `Explore first` and is re-run for the changed IDs after verification.

## Browser

- Two Playwright MCP servers are configured in `.mcp.json`:
  - `playwright-test` (`npx playwright run-test-mcp-server`, the Playwright test agents' server, from the suite's own Playwright version). It reads `e2e/playwright.config.ts` and opens the app by running the seed test `e2e/seed/seed.spec.ts` in the `seed` project, so it starts from the suite's saved session. It adds `planner_setup_page`, `browser_generate_locator`, `test_list`, `test_run` and `test_debug` (pauses a test at its failing line with the live page open). App mapping, verification, the live locator check in `qa-generate-test`, and live debugging in `qa-heal` prefer it.
  - `playwright` (`@playwright/mcp`, pinned). It runs an isolated in-memory profile at the suite's viewport (1680x906) and writes screenshots to `.playwright-mcp/` (ignored by git). Exploration of any URL uses it, and the other skills fall back to it when `playwright-test` cannot start from the seed.
- Of the Playwright test agents, only the planner is used, customized for Jira analysis. The stock generator writes locators into specs and imports `@playwright/test`, and the stock healer edits expected values, widens matchers and adds `test.fixme()`. Both break the rules here, so their tools are used inside `qa-generate-test` and `qa-heal` instead. Do not run `npx playwright init-agents` in this repository: it overwrites `.mcp.json` and the customized planner.
- The `seed` project runs one setup-only test with no scenario ID or assertion. It is excluded from code review and coverage.
- Use Claude in Chrome only when the user asks for it. It runs in the user's own browser with their sign-ins.
- The `browser-use` plugin is turned off in `.claude/settings.json`. Do not turn it back on for this workflow.
- Start each check from the seed state: on `playwright-test`, call `planner_setup_page` with project `seed` and seed file `seed/seed.spec.ts`. On the fallback server, or for a role other than `standard_user`, clear `localStorage` and `sessionStorage`, then sign in with a published test user.
- CI has no MCP browser. Skills that use it skip the live step there and rely on traces and `error-context.md`.

## Commands

Run these from `e2e/` (Node 22.18 or newer, required by the Allure 3 CLI; CI uses 22):

- `npm ci`, then `npx playwright install chromium`: one-time setup. Settings come from environment variables or `e2e/.env` (copy `.env.example`): `BASE_URL`, `E2E_ENV`, `STANDARD_USERNAME`, `STANDARD_PASSWORD`. The defaults point to the public demo and its published test account.
- `npm test`: run everything.
- `npm run test:smoke`, `npm run test:sanity`, `npm run test:feature`: one suite by tag (`@smoke`, `@sanity`, `@feature`).
- `npm run test:api`: the API project only.
- `npx playwright test --grep "LOGIN-001"`: one scenario by ID.
- `npx playwright test --grep @SB-123`: one Jira ticket's tests.
- `npx playwright test tests/features/<area>/`: one feature folder.
- `npx playwright test --project=setup`: run only the sign-in setup. Use it when every UI test fails before starting (missing session file or failed sign-in).
- `npx playwright show-trace <trace.zip>`: open a failure's trace from `test-results/`.
- `npm run typecheck`, `npm run lint`: static checks.
- `npm run report`: open the last HTML report.
- `npm run test:allure`: run everything and build the Allure 3 report in `allure-report/`. `npm run allure:generate` builds it from the last run, `npm run allure:open` serves it. Settings are in `allurerc.mjs`.
- `npm run capture`: a one-off probe that finds selectors and observed values. It is not part of the suite.

Run the coverage gap check from the repository root:

```bash
python3 .claude/skills/qa-coverage-gap/scripts/coverage_gap.py --project securebank
```

## Architecture (e2e/)

How a run works (`playwright.config.ts`):

- Projects: `setup` (`auth/auth.setup.ts`) signs in once and saves `e2e/.auth/standard.json`. `ui` (specs under `tests/features/` except `api/`) and `seed` depend on it and start from that session. `api` (`tests/features/api/`) has no browser session and uses the site origin as its base URL.
- Tests run one at a time (`workers: 1`, `fullyParallel: false`): the demo's state lives in each browser context, and the reporters expect a stable order.
- CI retries once and forbids `test.only`. Traces, screenshots and video are kept only on failure.
- Reporters: list, HTML (`playwright-report/`) and JUnit (`test-results/junit.xml`). `qa-heal` and the coverage gap script read these outputs.
- `env/config.ts` is the only reader of `process.env`. It adds a trailing slash to the base URL, so page routes are relative (`'dashboard'`, not `'/dashboard'`).
- Dependencies point downward: tests use fixtures, fixtures use pages and APIs, pages use utils and test data.

Folders:

- `auth/`: the sign-in setup. `roles.ts` names the session files and exports `EMPTY_STORAGE_STATE` for tests that must start signed out.
- `fixtures/`: `test` is extended with page objects and API clients. Specs import `test` and `expect` from here, never from `@playwright/test`.
- `pages/`: one class per page, with locators and actions only. Shared pieces are in `pages/components/`.
- `api/`: `ApiClient.ts`, `SessionApi.ts` (the only server endpoint) and `BankStateApi.ts` (reads the bank data held in `localStorage`, key `bank-app-v4`).
- `testData/`, `utils/`, `env/`: seeded values and messages, parsing helpers, and environment settings (`env/config.ts`).
- `tests/features/<area>/`: specs. Titles carry the scenario ID and legend tag. Tags select suites.
- `scripts/capture/`: probes used to find selectors and observed values.
- `seed/seed.spec.ts`: the seed test for the Playwright test agents (project `seed`). It opens the dashboard from the saved session.

## Facts that affect test code

- The app keeps all its data in the browser (`localStorage`), not on a server. Its only API call is the session check.
- The app exposes `data-testid` attributes on most controls. Prefer them.
- Each test context starts from the saved seed session, so balances can be asserted exactly.

## Test conventions

- Titles use the form `<ID> [<TAG>] <scenario title>`, for example `LOGIN-001 [POS] Sign in with standard_user lands on the dashboard`.
- Each test has exactly one suite tag (`@smoke`, `@sanity` or `@feature`), its module tag, and `@api`, `@security`, `@mutating` or `@defect-check` where they apply.
- Locators belong in page classes. Test data belongs in `testData/`. Assertions belong in the test body, written as web-first assertions.
- No selectors in specs, no `process.env` in specs, and no `waitForTimeout`. A fixed wait is allowed only with a comment that justifies it.
- Do not use `alert`, `confirm` or `prompt` dialogs.
- Use only the test users in `testData/users.ts`. Never use real credentials.
- A known defect is written with the correct expectation, tagged `@defect-check`, and wrapped in `test.fail(...)`. The test passes while the defect exists. When a `@defect-check` test fails, the defect is gone: remove `test.fail(...)` and update the scenario's status.
- Never weaken an assertion, widen a matcher, add a skip or retry, or change an expected result to match what the app does.
- Jira scenario IDs carry the ticket key, for example `SB-123-LOGIN-001`, and their tests also carry the ticket tag, for example `@SB-123`. Run one ticket's tests with `npx playwright test --grep @SB-123`.
- Assign the API layer only to operations that make a real request (see the exploration report's Network section). Client-side rules are checked in the UI, reading state through the `bankState` fixture.
- Before a commit, new or healed specs must pass `--repeat-each=3 --retries=0`.

## Git and pull requests

- The repository root is `integrated-qa-ai-workflow`. Run git from there.
- Stage only the files a run created or changed. Leave unrelated working-tree changes unstaged.
- Commit and push only when the generate or heal run is fully green. Then open a pull request against `main` with `gh pr create`.
- Never commit to `main`, never force-push, and never merge a pull request. A failing or stopped run leaves its changes uncommitted for review.
- Commit and pull request footers are the lines each skill specifies. No emoji.

## Jira

- Site: `amantestlab16.atlassian.net`. The project for this workflow is `SB` (Secure_Bank). `SAM1` is an example project; do not write to it.
- The workflow writes to Jira in these places only:
  - `qa-scenarios`, after the scenarios are approved: one comment with the scenario titles, and a move to `TC Creation In Progress`.
  - `qa-generate-test`: a move to `Automation In Progress` before generating; after the pull request, one comment with its link and a move to `Automation Review` if that transition exists.
  - `qa-coverage-gap`: one labelled Task per module with gaps (`qa-coverage-gap`, `qa-source-<source>`, `qa-module-<module>`), after approval. It comments on an open ticket with the same labels instead of creating a duplicate.
- The Atlassian MCP connection uses the deprecated v1 endpoint, which is removed on 2027-03-01. Replace the connector with `https://mcp.atlassian.com/v2/mcp`.

## CI

- `e2e.yml` runs smoke on pull requests, sanity on pushes to `main`, and everything nightly at 03:00 UTC. A manual run lets you choose the suite (default `smoke`).
- On a pull request, `e2e.yml` also runs every spec file the pull request adds or changes, so new `@feature` and `@sanity` tests are run before merge. Their failure evidence goes to `test-results-changed/`.
- `qa-heal.yml` runs when an E2E run on `main` completes with a failure. It runs `qa-heal`, verifies the result, and opens a draft pull request for a human to review. It never pushes to `main`. It accepts heal reports for SecureBank and Jira sources.
- `qa-heal.yml` needs the `ANTHROPIC_API_KEY` secret and the `QA_HEAL_ENABLED` variable set to `true`. Leave the variable unset to turn it off.

## Guardrail

Do not use emoji anywhere in this project: code, docs, skills, agents, commit messages, pull request text, and Jira tickets.
