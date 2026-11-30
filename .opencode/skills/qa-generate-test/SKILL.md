---
name: qa-generate-test
description: Generate Playwright + TypeScript tests for one feature of the SecureBank e2e suite from the test strategy and scenarios, placing each spec in e2e/tests/features/<area>/ and each locator or action in its page class. Then run the tests, review failures, fix them, and repeat until green or a stop condition is reached. When all tests pass, commit the changes on a branch and open a pull request. For a Jira ticket key, reads the ticket's strategy and scenarios (doc/jira-<KEY>-*.md) instead of the SecureBank ones. Use after qa-strategy, or when asked to generate, run and fix automated tests for a feature or a Jira ticket.
---

# qa-generate-test

Turn the approved scenarios into working Playwright tests, run them, and repair what breaks. One feature per invocation. The loop is: generate, run, review, fix, repeat.

## Inputs (read before writing any code)

Read these in full, in this order. The source is either the SecureBank app (the default) or a Jira ticket, given as a key such as `SB-123`.

1. The strategy: `doc/securebank-test-strategy.md`, or for a Jira ticket `doc/jira-<key>-test-strategy.md`. It holds the suite and decision for each scenario.
2. The scenarios: `doc/securebank-test-scenarios.md`, or for a Jira ticket `doc/jira-<key>-test-scenarios.md`. These hold the scenario IDs, tags, priorities, status and expected results for the feature.
3. `doc/securebank-exploration.md`: only the parts that describe the feature's pages, data and observed messages. A Jira source has no exploration report. Use `doc/jira-<key>-context.md` instead, for the ticket's acceptance criteria and quoted messages.
4. Framework standards: `e2e/README.md` (layers, conventions, tags, selectors, adding a test), `CLAUDE.md` (architecture and facts that affect test code), and `e2e/playwright.config.ts` (projects and `testMatch`).
5. Existing framework code to reuse: `e2e/fixtures/index.ts`, `e2e/pages/` (base class, the page for this feature, components), `e2e/testData/`, `e2e/utils/`, `e2e/api/`.
6. One existing spec as a style reference, for example `e2e/tests/features/login/login.spec.ts`.
7. The `playwright-best-practices` skill, for coding standards and patterns. If it does not exist, use the standards above and the existing code as the reference, and apply standard Playwright practice (web-first assertions, `getByTestId` and role locators, no fixed waits) where they do not conflict with them.


If the strategy or scenarios document is missing, stop and ask for `qa-strategy` or `qa-scenarios` to be run first. For a Jira key whose scenarios do not exist yet, run `qa-strategy` with the key, which generates them through `qa-jira-ticket` and `qa-scenarios`.

## Step 1: select scenarios

From the strategy's decision table, take the scenarios for the feature with these decisions:

| Decision | Generate? |
|---|---|
| `Automate now` | Yes |
| `Automate with data reset` | Yes, with a reset or fresh-session setup in the test |
| `Explore first` | No. Report the ID and skip it. Run `qa-verify` for it, then `qa-strategy` again. |
| `Isolated env only` | No. Report the ID and skip it. |
| `Drop` | No |

Also check the scenario status. A `Verify` scenario that the strategy marks `Automate now` must have its expected result confirmed first. For the SecureBank source, confirm it in the exploration report. For a Jira source, confirm it only if the ticket quotes the exact expected result in the context report. If it is not confirmed, skip it and report it.

Check for existing coverage before writing: `grep -rn "<ID>" e2e/tests`. Do not generate a test for an ID that already exists.

Jira scenario IDs carry the ticket key (for example `SB-123-LOGIN-001`), so they do not collide with SecureBank IDs. An older Jira file may still use bare module IDs such as `LOGIN-001`. If such an ID already exists in `e2e/tests` for a different behavior, do not reuse it and do not overwrite the existing test. Stop and report the collision so the ID can be renamed in its scenarios file.

## Step 1b: Jira status (only for a Jira source)

Before generating code, move the ticket to `Automation In Progress`:

1. Call `mcp__jira__getAccessibleAtlassianResources` for the `cloudId`, unless it is already known in this run.
2. Call `mcp__jira__getTransitionsForJiraIssue` with `issueIdOrKey` set to `<KEY>`. Find the transition whose name or target status is exactly `Automation In Progress`. Match the name exactly; do not guess a close one.
3. If no transition matches, stop and report the transitions the ticket does offer. Do not move it to a different status.
4. If the ticket is already in `Automation In Progress`, skip the transition and say so.
5. Otherwise call `mcp__jira__transitionJiraIssue` with that transition's ID, once. If it fails, report the error and continue with the generation, since the status is not needed to write tests.
6. Report the final status in the final message.

This step and the Jira update in Step 8 are the only Jira writes in this skill. For the SecureBank source, skip both.

## Step 2: generate the code

Put each piece in the layer that owns it:

| What | Where |
|---|---|
| Locators and actions for the feature's page | `e2e/pages/<Page>.ts`. Add missing locators here, not in the spec. |
| Shared UI pieces | `e2e/pages/components/` |
| Seed values, messages, routes, users | `e2e/testData/`. Add new values here, never inline in a spec. |
| Helpers for parsing or comparing | `e2e/utils/` |
| Test code | `e2e/tests/features/<area>/<area>.spec.ts` |

Rules for the spec:

- Import `test` and `expect` from `../../../fixtures`, never from `@playwright/test`.
- Title format: `<ID> [<TAG>] <scenario title>`, for example `LOGIN-001 [POS] Sign in with standard_user lands on the dashboard`. Use the scenario's ID, tag and title.
- Add `{ tag: [...] }` with exactly one suite tag (`@smoke`, `@sanity` or `@feature`), the module tag (`@login`, `@transfer`, ...), and `@security`, `@mutating` or `@defect-check` where they apply. For a Jira source, also add the ticket tag (for example `@SB-123`), so `npx playwright test --grep @SB-123` runs the ticket's tests.
- Use `test.use({ storageState: ... })` or `beforeEach` for setup. Each browser test starts from the saved seed session.
- Assert in the test body with web-first assertions (`toBeVisible`, `toHaveURL`, `toHaveText`). Read state through the page object.
- Do not put selectors in specs. No `page.locator('css')`, no `waitForTimeout`, no `process.env`.
- Do not use dialogs (`alert`, `confirm`, `prompt`). For security checks, assert the rendered text or the response.
- Do not use real credentials. Use only the test users in `testData/users.ts`.

Known defects: when the scenario is a defect candidate or the app is known to be wrong, write the test with the expected (correct) behavior, tag it `@defect-check`, and wrap the assertion in `test.fail(...)`. The test then passes while the defect exists. Never weaken an assertion to match what the app currently does.

API scenarios go in `e2e/tests/features/api/` and use the `api` project (no browser session), with the `sessionApi` or `bankState` fixtures.

## Step 2b: check new locators in the live app (Playwright MCP)

Before the first run, confirm that each new or changed locator finds exactly one element. This removes most locator failures before the fix loop starts. Skip this step when the Playwright MCP server is not available (for example in CI), and say so in the report.

1. Prefer the `playwright-test` server. Load `mcp__playwright-test__planner_setup_page`, `mcp__playwright-test__browser_navigate`, `mcp__playwright-test__browser_snapshot`, `mcp__playwright-test__browser_click`, `mcp__playwright-test__browser_type`, `mcp__playwright-test__browser_evaluate`, `mcp__playwright-test__browser_generate_locator` and `mcp__playwright-test__browser_close` in one ToolSearch call. Call `planner_setup_page` with `project` `seed` and `seedFile` `seed/seed.spec.ts`; the browser starts signed in, like the tests.
   If that server is unavailable or setup fails, use the `playwright` server: the same tools under `mcp__playwright__` (no `browser_generate_locator`). Clear storage (`() => { localStorage.clear(); sessionStorage.clear(); }`) and sign in as the scenario's user.
2. Open the page. Reach a dialog or later step the same way the test will.
3. For each element the test uses, call `browser_generate_locator` with its snapshot ref. Compare the result with the page-class locator. Prefer the page class's `data-testid` locator when both match the same element; adopt the generated one when the page class has none.
4. For each `getByTestId('<id>')`, run `() => document.querySelectorAll('[data-testid="<id>"]').length`. It must be `1`, or the count the test expects. For each role or label locator, confirm the role and accessible name appear once in `browser_snapshot`.
5. Fix any locator that finds 0 or more than 1 element in the page class before running. Close the browser.

If the ticket has `doc/jira-<key>-app-mapping.md`, start from the locators it recorded for each criterion.

## Step 3: static checks

From `e2e/`:

```bash
npm run typecheck
npx eslint <changed files>
```

Fix type and lint errors before running the browser tests.

## Step 4: run

Run the feature's tests, not the whole suite:

```bash
cd e2e
npx playwright test tests/features/<area>/
```

For a single scenario: `npx playwright test --grep "<ID>"`.

Keep the run output. Failures are reported in the list reporter; traces, screenshots and `error-context.md` files are under `e2e/test-results/`.

## Step 5: review failures

For each failing test, decide which of these it is. Read the error, the failing line, and the `error-context.md` or trace (`npx playwright show-trace <trace.zip>`) before deciding.

| Category | Evidence | Fix |
|---|---|---|
| Test or locator problem | Element not found, wrong selector, wrong wait, timing | Fix the locator or action in the page class, or the assertion's timing. Keep the expected result. |
| Test data problem | Wrong seeded value, wrong message text | Correct the value in `testData/`, checking it against the exploration report. |
| Environment or setup problem | Setup project failed, network error, session not saved | Fix setup and re-run. Do not change the test. |
| App behaves differently from the scenario | Observed behavior is clear and contradicts the expected result | Do not change the expected result to match. Mark `@defect-check` with `test.fail(...)` and note the defect in the scenario's status as `Defect candidate`. |
| Unclear | The report does not settle whether the app or the test is wrong | Stop the loop for this test and report it. |

## Step 6: loop

After each fix, return to Step 3 and re-run only the failing tests with `--grep`. Then re-run the feature folder once everything is green.

Stop when one of these holds:

- All generated tests pass, or are marked `@defect-check` and pass through `test.fail`.
- The same test fails with the same error after 3 fix attempts. Report it with the error and what was tried.
- A failure falls in the "Unclear" category.
- The app is unreachable, or the setup project cannot sign in. These are environment problems, not test problems.

Do not loop without progress. Each iteration must change something specific and must be justified by the failure's evidence.

## Step 7: report

Finish with:

- Scenarios generated, by ID, with the file path.
- Scenarios skipped and why (decision or status).
- Final run result: passed, failed, and `test.fail` (defect-check) counts, from the actual run output.
- Each fix made in the loop, and why.
- Anything still failing, with the error text and the next step.
- Anything that needs a human decision (defect confirmation, data change, unclear expected result).

Report what the run showed. If tests were not run, say so.

## Step 8: commit and open a pull request (only when all tests pass)

Run this step only when the first stop condition in Step 6 holds: every generated test passes, or is a `@defect-check` test that passes through `test.fail`, and typecheck and lint are clean. If any test is still failing, or the loop stopped on a different condition, do not commit or open a PR. Say so in the report instead.

Then run a stability check on the new spec files, from `e2e/`:

```bash
npx playwright test <new or changed spec files> --repeat-each=3 --retries=0
```

Every repetition must pass. If one fails, the test is flaky: go back to Step 5 and treat it as a timing problem. Do not commit a flaky test.

If the caller says not to commit (for example a CI prompt), skip the rest of this step and report the changed files.

1. **Scope the change.** Run `git status --short` from the repository root. Stage only the files this run created or changed: the feature's spec, its page class and components, the `testData/`, `utils/` or `api/` files it touched, and any scenario status update. Do not stage changes that were already in the working tree before this run (for example `.mcp.json` or other skill files). If you cannot tell whether a file belongs to this run, leave it unstaged and list it in the report.
2. **Branch.** If the current branch is `main`, create one named `test/<area>-automation` (for example `test/login-automation`), or `test/jira-<key>-automation` for a Jira source. If the branch is already a feature branch, use it. Never commit to `main`.
3. **Commit.** Use the subject `test(e2e): automate <area> scenarios` and a body that lists the scenario IDs. End the message with this line:
   `Generated by the qa-generate-test skill.`
4. **Push.** Run `git push -u origin <branch>`. If the push fails, report the error and stop. Never force-push.
5. **Open the PR.** First run `gh pr view <branch> --json url`. If a pull request is already open for the branch, the push has updated it. Do not open a second one; use its URL. Otherwise run `gh pr create --base main --head <branch>` with the title `test(e2e): <area> automation (<IDs or KEY>)`. If `.github/PULL_REQUEST_TEMPLATE.md` or a `.github/PULL_REQUEST_TEMPLATE/` folder exists, structure the body from it. Otherwise use these sections:
   - **Scenarios automated:** IDs, tags and the spec file path.
   - **Skipped:** each skipped ID with its reason (decision or status).
   - **Run result:** passed, failed and `test.fail` counts, copied from the actual run output.
   - **Fixes in the loop:** each fix and why it was made.
   - **Defect candidates:** the `@defect-check` IDs, if any.

   End the body with this line:
   `Generated by the qa-generate-test skill.`

   Pass the body with a heredoc. If `gh` is not authenticated, use the GitHub MCP `create_pull_request` tool with the same content.
6. **Update the Jira ticket (Jira source only).** Post one comment to `<KEY>` with `mcp__jira__addCommentToJiraIssue`: the PR URL, the scenario IDs automated, and the run counts. Then call `mcp__jira__getTransitionsForJiraIssue` and move the ticket to `Automation Review` only if a transition with exactly that name or target status exists. If none exists, skip the move and report the transitions the ticket offers. Make each call once; if one fails, report the error and continue.
7. **Stop after the PR.** Do not merge it or close it.
8. **Final message.** Report the PR URL, the branch name, the list of committed files, and the Jira comment and status. Also list any files left unstaged.

## Rules

- Scenario expected results come from the scenarios document. Do not invent expectations.
- Keep one behavior per test. Keep the scenario ID in the title.
- Locators belong in page classes, data in `testData/`, assertions in tests.
- Prefer the API layer when the strategy says the same check can run there.
- Do not edit `doc/` files as part of a generate-and-fix loop, except to update a scenario's status to `Defect candidate` when a defect is confirmed.
- Jira writes happen only for a Jira source: the status change in Step 1b, and the PR comment and `Automation Review` move in Step 8. Posting the scenario comment belongs to `qa-scenarios`.
- Commit and push only in Step 8, and only when every test is green. Never commit to `main`, never force-push, and never merge the pull request. Stopped or failing runs leave the changes uncommitted for the user to review.
