# SecureBank E2E framework

Playwright + TypeScript tests for the SecureBank demo at https://qaplayground.com/bank/.
Scenarios come from `../doc/securebank-test-scenarios.md`; the suite selection comes from `../doc/securebank-test-strategy.md`.

## Quick start

```bash
cd e2e
npm ci
npx playwright install chromium
npm run test:smoke      # fast gate, about 1 minute
npm test                # everything
npm run report          # open the HTML report
```

Requirements: Node 22.18 or newer (the Allure 3 CLI needs it; CI uses 22).

## Allure 3 report

Every run also writes raw results to `allure-results/` (the `allure-playwright` reporter in
`playwright.config.ts`). The report settings are in `allurerc.mjs`.

```bash
npm run test:allure       # run everything, then build allure-report/
npm run allure:generate   # build allure-report/ from the last run's allure-results/
npm run allure:open       # serve allure-report/ and open it in the browser
npx allure open allure-report --port 5252   # serve on a fixed port: http://localhost:5252
```

Run history (trends, flaky and new tests) is kept in `allure-history/` across local runs.
The reporter adds to `allure-results/` on every run. `npm run test:allure` clears it first; after a
plain `npm test`, delete it before the run if you do not want older results merged in.

## Layers

Dependencies point downward only: tests use fixtures, fixtures use pages and APIs, pages use utils and test data.

| Layer | Folder | What lives there |
|---|---|---|
| Config and env | `env/`, `playwright.config.ts`, `.env.example` | Base URL, user credentials, CI flag. Tests read `env`, never `process.env`. |
| Auth | `auth/` | `auth.setup.ts` signs in once and saves the session. `roles.ts` names the session files. |
| Fixtures | `fixtures/index.ts` | Builds page objects and API clients for each test. Specs import `test` from here. |
| Pages | `pages/` | One class per page. Locators and actions only. Assertions stay in the tests. |
| Components | `pages/components/` | Pieces shared across pages: the app shell (sidebar, topbar) and the data table. |
| API | `api/` | `SessionApi` for the one server endpoint. `BankStateApi` reads the client-side bank store. |
| Test data | `testData/` | Seeded values, messages, payloads, routes and users. |
| Utils | `utils/` | Money and date parsing, ordering checks, the XSS probe. |
| Tests | `tests/features/<area>/` | Specs grouped by feature. Titles carry the scenario ID, the legend tag and the suite tag. |
| Scripts | `scripts/capture/` | One-off exploration probes that produced the selectors and expected values. Not part of the suite. |

## Conventions

**Test titles** follow the scenario document: `LOGIN-001 [POS] Sign in with standard_user lands on the dashboard`.

**Tags** select suites:

| Tag | Meaning |
|---|---|
| `@smoke`, `@sanity`, `@feature` | Suite from the strategy. Each test has exactly one. |
| `@api` | Runs in the `api` project with no browser session. |
| `@mutating` | Changes data in the app. Safe here because each test starts from the saved seed session. |
| `@security` | Security checks (injection, exposure, session). |
| `@defect-check` | Documents a known defect. The test calls `test.fail(...)`, so it passes while the defect exists and fails once the defect is fixed. Remove the call when that happens. |
| `@login`, `@transfer`, ... | Module tags for filtering. |

**Selectors:** use `data-testid` when the app provides one, then accessible roles and labels. Avoid CSS classes and positional selectors.

**Data:** seeded values are exact. Each browser test starts from the seeded session in `.auth/standard.json`, so changes made by a test never leak into the next one.

**Page objects:** a page class exposes locators and actions. A test reads state through the page object and asserts in the test body. Keep new selectors in the page class, not in specs.

## Adding a test

1. Find the page class in `pages/`. Add a locator or action there if one is missing.
2. Add the test to the matching file in `tests/features/<area>/`, with the scenario ID, the legend tag and one suite tag.
3. Put any new test data in `testData/`, not inline.
4. Run `npx playwright test --grep "<ID>"` and `npm run typecheck`.

## Environments

Settings come from environment variables, or from `.env` in this folder (copy `.env.example`). Defaults point to the public demo.

| Variable | Default | Purpose |
|---|---|---|
| `BASE_URL` | `https://qaplayground.com/bank/` | App under test |
| `E2E_ENV` | `public-demo` | Name shown in logs; `ci` in CI |
| `STANDARD_USERNAME` | `standard_user` | Sign-in user for the auth setup |
| `STANDARD_PASSWORD` | `bank_sauce` | Its password |

The defaults are the public test accounts printed on the SecureBank login page.

## CI

`../.github/workflows/e2e.yml` runs the suite:

- pull requests run `@smoke`
- pushes to `main` run `@sanity`
- nightly runs and manual runs cover everything (manual runs can choose the suite)

Reports are uploaded as artifacts: the HTML report, the Allure report (`allure-report-<run id>`)
and a JUnit file. To view the Allure artifact, unzip it and run `npx allure open <folder>` from `e2e/`.

## Troubleshooting

- **Setup fails before any test runs:** the saved session file is missing or the sign-in failed. Run `npx playwright test --project=setup` on its own and read the error.
- **A test fails only in CI:** open the trace from the HTML report (`npx playwright show-trace <trace.zip>`).
- **A `@defect-check` test fails:** the defect is gone. Remove `test.fail(...)` and update the scenario status.
