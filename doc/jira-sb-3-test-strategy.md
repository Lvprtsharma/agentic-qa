# Jira SB-3 - Test Strategy

- Source: doc/jira-sb-3-test-scenarios.md (25 scenarios, approved 2026-11-29), with doc/jira-sb-3-app-mapping.md for context
- Goal: maximum coverage, minimum cost, fast feedback
- Status: approved as written (approval "Approve" given by the user in a question dialog and relayed by the qa-e2e coordinator, 2026-11-29)
- Pyramid shape: UI 25, API 0. Every SB-3 rule runs in the browser: sign-in, validation, the password toggle and navigation make no request (app mapping, Network: "client-side only"). The only server call, `GET /api/auth/get-session`, is not named by any criterion. The shape is therefore UI-only by necessity; each UI check is kept to one short page interaction, and SB-3-SEC-005 reads state through the `bankState` fixture instead of the screen.
- Ticket tag: every test carries `@SB-3`. Run with `npx playwright test --grep @SB-3`.
- Suite targets and runtimes (one worker, each check a few seconds):

| Suite | Count | Estimated runtime | Target |
|---|---|---|---|
| smoke | 5 | under 1 minute | under 3 minutes |
| sanity | 10 (Login module) | about 1 minute | under 10 minutes |
| feature | 10 | about 1 minute | nightly or on demand |

## Principles applied

1. Every criterion gets one cheap smoke check (AC1, AC2, AC3, AC4, AC6). AC5 is P2 and runs in sanity.
2. Push down: no API layer is available for these rules, so none is used. No `[API]` scenarios exist to drop.
3. Keep UI thin: each test opens one page from a clean context and checks one behavior. Sign-in tests start signed out (`EMPTY_STORAGE_STATE`); SB-3-LOGIN-004 starts from the saved `standard_user` session.
4. Do not automate the unknown: the 5 `Verify` scenarios are `Explore first`. That includes the cheap security payload checks, because their error text has not been observed and CLAUDE.md requires `qa-verify` to observe `Verify` scenarios before automation.
5. Merge overlaps: reviewed and none merged. SB-3-LOGIN-008 and -009 give the same message for different inputs; SB-3-LOGIN-005 and SB-3-SEC-001 give the same message for different inputs (SEC-001 is the enumeration check); SB-3-LOGIN-015 and -016 cover opposite toggle directions. Each is cost `S`.
6. Isolate destructive checks: none. Signing in writes only to the test's own browser context (`bank-app-v4` in that context's `localStorage`), so no scenario is `@mutating` and none needs a data reset. `locked_user` is a pre-locked published account; a sign-in attempt does not change it.
7. Expected results: the approved scenarios use the observed app behavior as the requirement (user decision, assumptions A1 to A8 in the scenarios file). `Ready` here rests on the app mapping run, not on ticket text.

## Smoke suite

| ID | Why in smoke |
|---|---|
| SB-3-LOGIN-001 | AC1: login page renders its controls |
| SB-3-LOGIN-002 | AC2: critical path, valid sign-in reaches the dashboard |
| SB-3-LOGIN-005 | AC3: invalid credentials are rejected |
| SB-3-LOGIN-008 | AC4: empty submit is blocked with a message |
| SB-3-FORGOT-001 | AC6: forgot password navigation works |

No data mutation. SB-3-LOGIN-010 (P1) is left to sanity: SB-3-LOGIN-008 already proves AC4 validation in smoke.

## Sanity suites (by module)

Login module (`@login`), 10 scenarios:

- SB-3-LOGIN-006, -009, -010, -014, -015, -016, -017, SB-3-SEC-001, SB-3-SEC-002, SB-3-SEC-004 (all Automate now)

Forgot password module: no sanity scenarios beyond the smoke check (SB-3-FORGOT-002 is P3, feature).

## Feature suite

10 scenarios: SB-3-LOGIN-003, -004, -007, -011, -012, -013, -018, SB-3-FORGOT-002, SB-3-SEC-003, SB-3-SEC-005. All are Automate now.

## Cost and value summary

| Count by | Values | Total |
|---|---|---|
| Layer | UI 25, API 0 | 25 |
| Suite | smoke 5, sanity 10, feature 10 | 25 |
| Cost | S 24, M 1, L 0 | 25 |
| Value | H 9, M 11, L 5 | 25 |
| Decision | Automate now 25, Explore first 0, Automate with data reset 0, Isolated env only 0, Drop 0 | 25 |

Tags beyond the suite tag (all tests also carry `@SB-3`):

| Tag | Scenarios |
|---|---|
| `@login` (module) | all SB-3-LOGIN-* and SB-3-SEC-* (23) |
| `@forgot-password` (module) | SB-3-FORGOT-001, -002 (2) |
| `@security` | SB-3-SEC-001 to -005, SB-3-LOGIN-017 (6) |
| `@mutating` | none |
| `@defect-check` | none (no defect candidates) |
| `@api` | none |

## Scenario decisions (full table)

| ID | Layer | Suite | Cost | Value | Decision | Note |
|---|---|---|---|---|---|---|
| SB-3-LOGIN-001 | UI | smoke | S | M | Automate now | Signed out. Visible controls only; no test of the credentials panel (A2) |
| SB-3-LOGIN-002 | UI | smoke | S | H | Automate now | Signed out, then sign in; asserts URL and "Welcome back, Alex" |
| SB-3-LOGIN-003 | UI | feature | S | M | Automate now | Keyboard submit; same outcome as LOGIN-002 |
| SB-3-LOGIN-004 | UI | feature | S | M | Automate now | Starts from the saved standard_user session (A3) |
| SB-3-LOGIN-005 | UI | smoke | S | H | Automate now | Exact error text and URL |
| SB-3-LOGIN-006 | UI | sanity | S | M | Automate now | Case sensitivity (A4) |
| SB-3-LOGIN-007 | UI | feature | S | L | Automate now | Field values after failure (A4); low impact but cost S, so kept |
| SB-3-LOGIN-008 | UI | smoke | S | H | Automate now | Single message, username first (A5) |
| SB-3-LOGIN-009 | UI | sanity | S | M | Automate now | Same message as LOGIN-008, different input; kept |
| SB-3-LOGIN-010 | UI | sanity | S | H | Automate now | P1 placed in sanity; LOGIN-008 covers AC4 in smoke |
| SB-3-LOGIN-011 | UI | feature | S | M | Automate now | Dismiss or start clean so the message is not a leftover (mapping step d) |
| SB-3-LOGIN-012 | UI | feature | S | L | Automate now | Stale message behavior (A5); kept as a regression guard while A5 is open |
| SB-3-LOGIN-013 | UI | feature | S | L | Automate now | Dismiss control |
| SB-3-LOGIN-014 | UI | sanity | S | M | Automate now | Input type is password on load |
| SB-3-LOGIN-015 | UI | sanity | S | M | Automate now | Toggle to plain text, toggle name "Hide password" |
| SB-3-LOGIN-016 | UI | sanity | S | M | Automate now | Toggle back, value unchanged |
| SB-3-LOGIN-017 | UI | sanity | S | H | Automate now | Verified: "Your account has been suspended. Please contact support."; `@security` |
| SB-3-LOGIN-018 | UI | feature | S | L | Automate now | Verified; kept (user decision) for the no-truncation and no-overflow checks that LOGIN-005 does not cover |
| SB-3-FORGOT-001 | UI | smoke | S | M | Automate now | Signed out; URL and "Reset your password" |
| SB-3-FORGOT-002 | UI | feature | S | L | Automate now | Back link |
| SB-3-SEC-001 | UI | sanity | S | H | Automate now | Enumeration check: exact same text as LOGIN-005; `@security` |
| SB-3-SEC-002 | UI | sanity | S | H | Automate now | Signed out, protected route redirects; `@security` |
| SB-3-SEC-003 | UI | feature | S | M | Automate now | Verified. Assert text, no `b` element, literal field value; no dialog; `@security` |
| SB-3-SEC-004 | UI | sanity | S | H | Automate now | Verified. Payload in both fields; `@security` |
| SB-3-SEC-005 | UI | feature | M | H | Automate now | State check through `bankState`: compare password locations before and after sign-in. Seeded plain-text passwords accepted as demo design by the user (no `@defect-check`); `@security` |

## Actions before automation

Re-run after qa-verify (2026-11-29, doc/jira-sb-3-verification-2026-11-29-1257.md, approved). Changed IDs only:

| ID | Old decision | New decision | Other change |
|---|---|---|---|
| SB-3-LOGIN-017 | Explore first (cost M) | Automate now | cost S |
| SB-3-LOGIN-018 | Explore first | Automate now | kept, not dropped |
| SB-3-SEC-003 | Explore first (cost M) | Automate now | cost S |
| SB-3-SEC-004 | Explore first | Automate now | none |
| SB-3-SEC-005 | Explore first | Automate now | expected result narrowed; no defect (user decision) |

Items 1 and 2 below are done.

1. Run `qa-verify` for the 5 `Explore first` scenarios: SB-3-LOGIN-017, SB-3-LOGIN-018, SB-3-SEC-003, SB-3-SEC-004, SB-3-SEC-005. Then re-run this skill for any changed IDs only.
   - SB-3-SEC-005 may become a defect candidate if the session state holds the entered password. Any mismatch is reported as a defect candidate, never as a corrected expectation.
2. Jira writes pending from `qa-scenarios`: the scenario-title comment on SB-3 was denied by the Claude Code permission system, and the move to `TC Creation In Progress` (transition ID `2`, "In Test Cases Creation") was therefore not made. These need a permission decision by the user before or alongside `qa-generate-test`.
3. Framework for `qa-generate-test` (user decision 2026-11-29: build only the minimal SB-3 framework, do not restore from git):
   - `auth/auth.setup.ts`, and `auth/roles.ts` with `STORAGE_STATE.standard` and `EMPTY_STORAGE_STATE`
   - `fixtures/index.ts` with `loginPage`, `forgotPasswordPage`, `dashboardPage` and `bankState`
   - `testData/users.ts` (published users `standard_user` and `locked_user`), message constants, and `ROUTES`
   - `pages/LoginPage.ts`, `pages/ForgotPasswordPage.ts`, `pages/DashboardPage.ts`
   - The seed (`seed/seed.spec.ts`) needs `ROUTES` and the `dashboardPage` fixture so that the `playwright-test` server can start from it.
   - `bankState` is needed only for SB-3-SEC-005 (after verify).
4. Locators: reuse the app mapping's `data-testid` values. The Show/Hide toggle and the Dismiss error button have no `data-testid`; use role and accessible name.
5. Every sign-in scenario except SB-3-LOGIN-004 must start signed out. The `ui` project's default storage state is the saved session, so each such spec overrides it with `EMPTY_STORAGE_STATE`.
