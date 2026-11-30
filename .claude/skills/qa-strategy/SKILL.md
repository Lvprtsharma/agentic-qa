---
name: qa-strategy
description: Review a test scenarios document (doc/<project>-test-scenarios.md, or doc/jira-<KEY>-test-scenarios.md for a Jira ticket) and decide which scenarios belong at which level of the test pyramid (API or UI), tag each as smoke, sanity or feature, and estimate automation and run cost, optimizing for maximum coverage, minimum cost and fast feedback. For a Jira ticket key, generates the scenarios first through qa-jira-ticket and qa-scenarios. Use after qa-scenarios, before automation, or when asked for a test strategy for a Jira ticket.
---

# qa-strategy

Decide what to automate, at which layer, in which suite, and at what cost. The goal is maximum risk coverage for minimum cost and fast feedback.

## Inputs

- Scenarios: `doc/<project>-test-scenarios.md`. Read all of it. Every scenario ID, tag, priority and status matters.
- The exploration report (`doc/<project>-exploration.md`) only when a scenario's expected result needs context.
- Or a Jira ticket key (for example `SB-123`). See "Jira ticket input" below.

If a scenarios document is missing for an app, stop and ask for `qa-scenarios` to be run first.

## Jira ticket input

When the user gives a Jira ticket key:

1. If `doc/jira-<key>-test-scenarios.md` exists, use it. Do not regenerate it unless the user asks.
2. If it does not exist:
   a. Run `qa-jira-ticket` for the key. This writes `doc/jira-<key>-context.md`.
   b. Run `qa-scenarios` on that context file. This writes `doc/jira-<key>-test-scenarios.md`, posts the scenario titles as a Jira comment, and moves the ticket to `TC Creation In Progress`. Those Jira steps are part of `qa-scenarios`; do not repeat them here.
3. Then apply this skill to `doc/jira-<key>-test-scenarios.md`.

A Jira source has no exploration report, so nothing is `Ready` unless the ticket quotes the exact expected result. Most scenarios will be `Verify`, and the rules below send them to `Explore first`. `qa-verify` then confirms them in the live app. Say this in the strategy's "Actions before automation" section.

## Re-run after qa-verify

When `qa-verify` has changed statuses or expected results, re-run this skill on the same source. Update only the rows whose status, expected result or `Re-layer` note changed, and keep every other row as it is. List the changed IDs, with their old and new decisions, at the top of "Actions before automation".

## Output

- From an app: `doc/<project>-test-strategy.md`, where `<project>` matches the scenarios document.
- From a Jira ticket: `doc/jira-<key>-test-strategy.md`, using the same key as the scenarios document.

## Pyramid layers

| Layer | What it tests | Typical cost | Use for |
|---|---|---|---|
| API | Service contract, business rules, authorization, data integrity | Low: fast, stable, no browser | Logic, validation, security checks, data consistency |
| UI (E2E) | Rendered text, navigation, user flow, browser-only behavior | High: slower, more flaky, more maintenance | Critical user journeys, visible messages, browser behavior |

Unit tests are out of scope: no source code was explored. Keep the pyramid shape: most automated checks at the API layer, a small number of UI journeys at the top. If a check can run at the API layer with the same confidence, prefer the API layer.

Assign the API layer only when the operation makes a real request: one listed in the exploration report's Network section, or observed by `qa-verify`. SecureBank keeps its data in the browser, and its only server call is the session check. Most of its business rules therefore run client-side and cannot be tested at the API layer. For those rules, the cheap check is a UI test that reads the bank state through the `bankState` fixture, instead of scraping the screen. Note "state check" in the Note column. An `[API]` scenario with no real request gets the decision `Drop` (if a UI or state scenario already covers the rule) or a UI layer with a note.

## Suite tags

| Suite | Purpose | Selection rule | Target runtime |
|---|---|---|---|
| `smoke` | Confirms the app is up and the critical path works. Gates every build. | P1, cheapest checks that cover each critical module, no data mutation | Under 3 minutes |
| `sanity` | Narrow check after a change to one module | Important P1 and P2 checks for one module, including targeted security | Under 10 minutes per module |
| `feature` | Full functional and negative coverage | Everything else that is automatable | Nightly or on demand |

Every scenario receives exactly one suite tag.

## Cost model

Cost reflects effort to automate and the cost to run and maintain the check.

| Cost | Meaning |
|---|---|
| `S` | Small. Single action or read, no data mutation, stable, under a few seconds |
| `M` | Medium. Multi-step, needs test-data reset, or depends on timing or unexplored behavior |
| `L` | Large. Flaky-prone (timing, multiple tabs, layout), long-running, environment-dependent, or heavy setup |

## Value model

Value reflects the risk the scenario covers.

| Value | Meaning |
|---|---|
| `H` | Money movement, authentication, authorization, data integrity, or a P1 defect candidate |
| `M` | Important functional behavior, or a P2 scenario with no unique coverage |
| `L` | Cosmetic, duplicated elsewhere, or low-impact |

Value comes from priority and risk, not from the number of steps. A security or money-movement check is at least `M`.

## Decision rules

Assign one decision per scenario:

| Decision | When |
|---|---|
| `Automate now` | Expected result is observed (`Ready`) or the check is a defect check, and cost is `S` or `M` |
| `Automate with data reset` | Mutates balances or records. Requires a reset or cleanup step before the next run |
| `Explore first` | Status is `Verify` and the expected result is not yet observed. Run `qa-verify` next, then re-run this skill |
| `Isolated env only` | Destructive or can lock shared accounts. Never run against shared seed data |
| `Drop` | Duplicates another scenario's coverage, or value is `L` and cost is `M` or `L` |

Selection principles:

1. **Smoke** is the minimum set that proves the system is alive and critical paths work. Prefer the API layer when it gives the same signal. Do not mutate data in smoke unless required.
2. **Push checks down.** If a rule can be checked at the API layer, do not repeat it in the UI. The UI keeps only what the user actually sees: messages, navigation, rendering.
3. **Keep UI thin.** A UI check is worth its cost only when it verifies something the API cannot.
4. **Do not automate what is unknown.** `Verify` items go to `Explore first` unless they are cheap security checks whose failure is clearly defined.
5. **Merge overlaps.** When two scenarios test the same rule, keep the cheaper one and mark the other `Drop` with the reason.
6. **Isolate destructive checks.** Lockout, data reset, and anything that changes shared accounts run only in an isolated environment.

## Procedure

1. Read the scenarios document. List every ID, tag, priority, status and expected result.
2. For each scenario, assign: pyramid layer, suite, cost, value, decision, and a one-line note. The note explains any choice that is not obvious from the scenario.
3. Build the smoke set first. Confirm it has one or more checks for every critical module, runs without mutating data unless necessary, and fits the runtime target.
4. Apply the overlap and push-down rules. Mark merges and drops with the replacement scenario ID.
5. Count: by layer, by suite, by cost, by value, and by decision. Check that the counts add up to the total.
6. Write the strategy document.

## Document structure

```markdown
# <Project> - Test Strategy

- Source: doc/<project>-test-scenarios.md
- Goal: maximum coverage, minimum cost, fast feedback
- Pyramid shape and counts
- Suite targets and runtimes

## Principles applied
## Smoke suite
## Sanity suites (by module)
## Feature suite
## Cost and value summary
## Scenario decisions (full table)
## Actions before automation
```

The full table has one row per scenario:

| ID | Layer | Suite | Cost | Value | Decision | Note |

## Rules

- Every scenario ID from the scenarios document appears exactly once in the decisions table.
- Tags are always one of `smoke`, `sanity`, `feature`.
- Decisions follow the rules above. If a decision overrides a rule, the note says why.
- Do not write automation code or selectors. Do not change scenario expected results. If a scenario looks wrong, flag it in the actions section instead.
