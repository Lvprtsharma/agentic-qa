---
name: qa-code-review
description: Review the SecureBank Playwright + TypeScript e2e code as an SDET Lead or QA manager. Checks framework standards (layers, page objects, fixtures, tags, titles), readable method and test names, magic values, fixed waits (sleeps must carry a justifying comment), selector and assertion quality, and test isolation. Runs typecheck and lint, then reports findings ranked by severity with file and line references. Use before merging automation, or when asked to review, audit or check the code against standards.
---

# qa-code-review

Review the automation as a SDET Lead or QA manager would before it reaches CI: is it correct, is it maintainable by someone who did not write it, and does it follow the framework's own rules? Report what is wrong and where. Do not rewrite code unless asked.

## Inputs

Read these first. They define the standard:

1. `e2e/README.md`: layers, conventions, tags, selector priority, "Adding a test".
2. `CLAUDE.md`: architecture and facts that affect test code.
3. `e2e/playwright.config.ts`: projects, `testMatch`, retries, workers.
4. `e2e/eslint.config.mjs` and `e2e/tsconfig.json`: enforced lint and type rules.

Then review the code under `e2e/` (excluding `scripts/capture/`, which is out of scope, and `seed/seed.spec.ts`, the Playwright agents' setup-only seed, which by design has no scenario ID, suite tag or assertion, and generated folders `node_modules`, `playwright-report`, `test-results`, `.auth`).

## Procedure

1. **Run the static checks** from `e2e/`: `npm run typecheck` and `npm run lint`. Record the output. Failures are findings.
2. **Run the mechanical scans**, then read each flagged line in context. A grep hit is a lead, not a finding, until you have read it.
   - Fixed waits: `waitForTimeout`, `setTimeout`, `sleep(`.
   - `any` types, `@ts-ignore`, `@ts-expect-error`.
   - `process.env` outside `env/config.ts`.
   - Direct locators in specs: `page.locator(`, `page.getByText(`, `page.getByRole(`, `.first()`, `.nth(`, `.last()`.
   - Test-title format: `<ID> [<TAG>] <title>`.
   - Suite tag: exactly one of `@smoke`, `@sanity`, `@feature` on each test.
   - Skips and focus: `test.skip`, `test.only`, `.only(`, `fixme`.
   - Literals: numbers and quoted strings inside specs and page objects.
   - Assertion shape: `expect(...).toBe(true|false)`, `expect(a && b)`, assertions on `innerText().includes(...)`.
   - Conditionals in tests: `if (` inside a `test(` body.
   - Leftover markers: `TODO`, `FIXME`, `XXX`.
3. **Read every spec and page object** that the scans touch. Judge naming, structure and intent by reading the code, not only by grep.
4. **Check against each rule below** and record a finding for each violation, with file and line.
5. **Rank findings** by severity and write the report.

## Review rules

### 1. Framework standards

- Specs import `test` and `expect` from `fixtures/index.ts`, never from `@playwright/test`.
- Specs use page objects from fixtures. No direct `page.locator(...)` or `page.getByRole/getByText` for application elements. Locators live in `pages/` or `pages/components/`.
- Page classes hold locators and actions only. Assertions stay in tests. A page method that returns a boolean for a test to assert on is acceptable only when there is no locator to assert against.
- New test data is in `testData/`, not inline.
- API checks use the `api` project and the API fixtures, not a browser page.
- Each test has exactly one suite tag and a module tag. `@mutating` and `@defect-check` are used where they apply.
- Titles carry the scenario ID and legend tag. The ID must exist in `doc/securebank-test-scenarios.md` or in one `doc/jira-<key>-test-scenarios.md`. A test title with no traceable ID is a finding. A test whose ID comes from a Jira file must also carry that ticket's tag (for example `@SB-123`).
- Defect checks use `test.fail(...)` with a message naming the defect ID, and the test is tagged `@defect-check`.
- No `test.only`, `test.skip` without a reason, or `fixme` left in committed code.
- Dependencies point downward: tests use fixtures, fixtures use pages and APIs, pages use utils and test data. A page importing a spec, or a util importing a page, is a finding.

### 2. Fixed waits

- `waitForTimeout`, `setTimeout`, or any sleep is a finding by default. Web-first assertions and `expect.poll` wait on the condition instead.
- A fixed wait is allowed only when a comment directly above it explains why no condition is available and what it waits for. A bare comment such as "wait" does not count. Report a justified wait as a note, not a violation.
- Retries used to hide flakiness (`toPass` with no comment, `retries` in a test) are findings.

### 3. Magic values

A magic value is a number, date, amount, ID, message text or URL in a test or page that a reader cannot tie to a named source. Values from the seed or the exploration report belong in `testData/` or `utils/` under a name.

- Flag hard-coded numbers in assertions, such as `toHaveCount(5)` or `>= 500`, unless the name of the assertion makes the meaning obvious (`toHaveCount(0)` for "absent" is acceptable).
- Flag inline strings that repeat a seed value, message, date, reference number, or account name.
- Flag literal credentials-like values (`'NewPass123!'`) in specs. Move them to `testData/` with a name that says what they are.
- Flag magic regexes that embed seed numbers (`/of 18/`) when a named constant exists or should exist.
- Flag magic sentinel strings (`'zzzzqqq'`) unless a name explains them.
- HTTP status codes in API specs are acceptable when the assertion name says what is checked; name them if they repeat.

### 4. Naming

- Test titles: a reader should know the behavior from the title alone. Title = `<ID> [<TAG>] <behavior in plain words>`. Flag vague titles.
- Methods: verbs that describe the user action or the observed value (`signIn`, `chooseFrom`, `unreadCount`, `balanceOf`). Flag names that hide intent (`doIt`, `check`, `handle`, `process`), names that promise more than they do, and names that are too generic (`text()`, `open()` on several classes with different meanings).
- Consistency: the same concept has the same method name across pages. Flag `goto()` on one page and `open()` on another for the same action unless the difference is intentional and documented.
- Locator fields: named after the element's role in the page (`submit`, `forgotPasswordLink`), not after its position or CSS class.
- Variables: no single letters outside short loops; no abbreviations that a new team member would not know.
- A method that performs several steps must say so in its name, or be split. Flag a method whose name does not describe all its steps.

### 5. Readability of intent

- A reader should understand each test in one pass: arrange (preconditions and data), act (one user action or a small flow), assert (the expected result). Flag tests that mix several behaviors or bury the assertion.
- Flag conditionals inside test bodies (`if`/`else`). A test must follow one path. Split into two tests or make the state explicit.
- Flag loops that assert inside them without a clear reason, and assertions whose failure message does not say what they check.
- Boolean-wrapped assertions (`expect(a && b).toBe(false)`) hide which part failed. Flag them and recommend separate assertions.

### 6. Selectors and assertions

- Selector priority: `data-testid`, then role and accessible name, then label or text. Flag CSS class selectors and XPath.
- Flag positional selectors (`.first()`, `.nth()`, `.last()`) unless the position is the behavior under test. Flag them when a stable selector exists.
- Assertions are web-first (`toBeVisible`, `toHaveText`, `toHaveURL`), not `isVisible()` followed by a plain `expect(boolean)`.
- Flag `page.locator('body')` as a source for assertions. Use the element that carries the behavior.
- Flag tests that assert only "no error" without asserting the expected outcome.

### 7. Isolation and data safety

- Tests that change data (`@mutating`) must start from the seeded session. Flag any test that depends on another test's effect.
- Flag tests that depend on execution order.
- Flag tests that use real credentials. Only the published test users are allowed.
- Flag tests that trigger browser dialogs, or that set up `page.on('dialog')` to accept them.

### 8. Scope and maintainability

- One feature per spec file, in `tests/features/<area>/<area>.spec.ts`.
- Flag duplicate coverage: two tests asserting the same rule at the same layer.
- Flag a UI check that the strategy assigns to the API layer, when that is clear from the scenarios document.
- Flag dead code: unused imports, unused fixtures, unused page methods.

## Severity

| Severity | Meaning | Examples |
|---|---|---|
| `Blocker` | Breaks the build, hides a failure, or gives false passes | Typecheck or lint error, `test.only` committed, assertion that cannot fail, unguarded conditional that skips assertions |
| `Major` | Breaks a framework standard or makes a test unreliable | Fixed wait without comment, selector in a spec, test with no scenario ID, dependent test order |
| `Minor` | Harms readability or maintainability | Magic value, vague name, boolean-wrapped assertion, positional selector |
| `Note` | Acceptable, but worth recording | Justified fixed wait with a comment, intentional positional selector |

Apply severity by impact on the suite, not by the number of occurrences.

## Report format

Use a severity-ranked list. Each finding gives:

- **Severity** and a short title.
- **Location**: `e2e/<path>:<line>`.
- **Problem**: what is wrong, one sentence.
- **Why it matters**: the consequence for the suite or the reader, one sentence.
- **Fix**: the specific change, not a general principle.

Close with:

- Static checks: typecheck and lint results, with the exit status.
- Counts by severity.
- Rules that passed with no findings, so the reader knows they were checked.
- Anything you could not judge from the code alone, and what would settle it.

Do not invent findings. A rule with no violation is reported as passed. Quote the code you cite.

## Rules for the reviewer

- Review the code as written. Do not change it unless the user asks for fixes.
- Read the code before reporting. A grep hit that is correct in context is not a finding.
- Be specific. "Improve naming" is not a finding. "`LoginPage.goto()` and `DashboardPage.open()` do the same action under different names" is.
- Keep the tone factual and short. The purpose is to help the author improve the code, not to score it.
