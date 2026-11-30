---
name: qa-scenarios
description: Turn a qa-explore exploration report (doc/<project>-exploration.md) or a qa-jira-ticket context report (doc/jira-<KEY>-context.md) into a structured set of test scenarios covering positive, negative, edge, API and security cases, with legend tags in every title. Writes the scenarios to a markdown file and can post the scenario titles to the Jira ticket. Use after qa-explore or qa-jira-ticket, or when asked to write test scenarios for an app or a Jira ticket.
---

# qa-scenarios

Write test scenarios the way a Senior Test Engineer would: traceable to observed behavior, risk-based, and easy for a human reviewer to scan.

## Inputs

Use one of these two sources. Read it fully before writing anything.

- **Exploration report:** `doc/<project>-exploration.md`. If it is missing, stop and ask for `qa-explore` to be run first.
- **Jira context report:** `doc/jira-<KEY>-context.md`, produced by `qa-jira-ticket`. If it is missing and a Jira key was given, run `qa-jira-ticket` first. Acceptance criteria, business rules, comments and linked Confluence content are the basis. Use the ticket's own values. Nothing in a Jira report counts as observed, so every expected result from it is `Verify` unless the ticket quotes the exact message or value, in which case the scenario cites the ticket line and is `Ready`.
- **Jira app mapping:** `doc/jira-<key>-app-mapping.md`, from `qa-app-mapping` (the `playwright-test-planner` agent). Read it with the context report when it exists. Use its pages, controls and observed text for each criterion, and set statuses from it:
  - `Behaves as required`: the scenario may be `Ready`, quoting the observed text and naming the mapping's AC number.
  - `Behaves differently`: `Defect candidate`, stating the ticket's requirement and the observed result. The ticket wins.
  - `Not present` or `Not observable here`: `Verify`.
  - Each "Question for the product owner" becomes an open question in the scenarios file, next to the scenarios it affects. Do not guess the answer.

## Output

- From an exploration report: `doc/<project>-test-scenarios.md`, where `<project>` matches the exploration report's name.
- From a Jira context report: `doc/jira-<key>-test-scenarios.md`, using the same key as the context file.

Always write the scenarios to this markdown file, even when they are also shown in chat. The file is the reviewable record.

## Jira updates (only for a Jira source): comment, then status

Run these only after the user approves the scenarios file. Show the file, wait for approval, then post. The approval is the go-ahead, so do not ask a second time. In the `qa-e2e` agent, the scenario approval stop is that approval. If the user asks for changes, revise the file and post only the approved version.

Post the scenario titles to the source ticket as one Jira comment:

1. Call `mcp__jira__getAccessibleAtlassianResources` for the `cloudId`, unless it is already known in this run.
2. Build the comment body from the scenario IDs and titles only. One line per scenario, grouped by module heading. Format each line as `<ID> <Title>`, for example `LOGIN-001 [POS] Sign in with ...`.
   - Do not include priorities, statuses, expected results, preconditions, or any other column.
   - Put a first line such as `Test scenario titles generated from the <KEY> ticket. Full list: doc/jira-<key>-test-scenarios.md`.
3. Call `mcp__jira__addCommentToJiraIssue` with `issueIdOrKey` set to `<KEY>` and `contentFormat` set to `markdown`. Post once. If the call fails, report the error and do not retry in a loop.
4. Report the comment ID, or the error, in the final message.

After the comment is posted, move the ticket to the status `TC Creation In Progress`:

1. Call `mcp__jira__getTransitionsForJiraIssue` with `issueIdOrKey` set to `<KEY>`. Find the transition whose name or target status is exactly `TC Creation In Progress`. Match the name exactly; do not guess a close one.
2. If no transition matches, stop and report the transitions the ticket does offer. Do not move it to a different status.
3. If the ticket is already in `TC Creation In Progress`, skip the transition and say so.
4. Otherwise call `mcp__jira__transitionJiraIssue` with that transition's ID, once. If it fails, report the error and do not retry in a loop.
5. Report the final status in the final message.

These two Jira writes (the comment and the transition) are the only places this skill writes to Jira.

## Legend (required in every scenario title)

Each title starts with exactly one type tag:

| Tag | Meaning |
|---|---|
| `[POS]` | Positive: valid input, expected success path |
| `[NEG]` | Negative: invalid input, failure handling, rejected actions |
| `[EDGE]` | Edge: boundaries, empty or extreme values, unusual state, timing |
| `[API]` | API: request/response contract, status codes, data integrity at the service layer |
| `[SEC]` | Security: authentication, authorization, injection, data exposure, session handling |

Priority legend:

| Priority | Meaning |
|---|---|
| `P1` | Critical. Smoke suite. Blocks release if failing. |
| `P2` | Important. Regression suite. |
| `P3` | Extended. Run in full regression or on demand. |

Status legend (in the Status column):

| Status | Meaning |
|---|---|
| `Ready` | Expected result is backed by an observed behavior (exploration report or a `qa-verify` run), or quoted exactly from the Jira ticket |
| `Verify` | Expected result is not yet observed. `qa-verify` confirms it before automation |
| `Defect candidate` | Observed behavior conflicts with what the app implies or the ticket requires |

## Procedure

1. **Read the whole source report** (exploration or Jira context). Build a list of pages, fields, actions, validations, data values, observations, and unverified items. For a Jira source, the list is the acceptance criteria, business rules, roles, messages, and open questions.
2. **Map each module.**
   - For an exploration report, use the app's modules (Login, Roles, Dashboard, Accounts, Transfer, Send Money, Bill Pay, Transactions, Apply for a Loan, Notifications, Profile, Session, API, Security), with one ID prefix per module, for example `LOGIN-001`.
   - For a Jira source, use only the modules the ticket touches. Prefix every ID with the ticket key, for example `SB-123-LOGIN-001`. This keeps Jira IDs from colliding with SecureBank IDs or with another ticket's IDs.
3. **Derive scenarios per module** across all five tag types. Do not stop at happy paths. For each field, ask: what is the empty value, the boundary, the invalid format, and the exploit payload?
4. **Anchor expected results to the report.**
   - If the report observed the behavior, quote the exact message or value and set Status to `Ready`.
   - If it did not, write what the expectation should be and set Status to `Verify`. Do not present an unobserved message as fact.
   - If the report shows a conflict, set Status to `Defect candidate` and say what conflicts.
5. **Use observed data.** Reuse the exact values from the report, such as balances, row counts, and reference numbers.
6. **Keep scenarios at behavior level.** One behavior per scenario. Steps are brief. Put a precondition and test data in each scenario, not inline.
7. **Review before writing.** Remove duplicates, check every ID is unique, check every tag is present, and check that each module has at least one `[POS]`, one `[NEG]`, and one `[SEC]` where the module accepts input.
8. **Flag destructive scenarios.** Anything that changes shared seed data, such as "Reset All My Data", must be marked to run only in an isolated environment.

## Security and API rules

- Test security for the app's own behavior: input handling, session handling, authorization, error disclosure, and exposure of sensitive data. Use non-executing payloads and assert the rendered text or the response, not a browser dialog. Do not trigger `alert()`-style dialogs during browser runs.
- API scenarios must be stated as contracts, and only for requests the app actually makes. Check the exploration report's Network section. If an operation is client-side only (no request), do not write an `[API]` scenario for it. Write the rule as a UI or state check instead, tagged by what it tests (`[NEG]`, `[EDGE]`, `[SEC]`). If the report has no Network section, write the `[API]` scenario as `Verify` and say the endpoint is unconfirmed. Do not invent paths or payloads.
- Do not use real credentials. Use only test credentials published by the app or supplied by the user.

## Document structure

```markdown
# <Project> - Test Scenarios

- Source: doc/<project>-exploration.md, or doc/jira-<key>-context.md
- Legend: tag, priority, status
- Summary counts by tag and priority

## Legend
## Preconditions and test data
## <Module>
| ID | Priority | Status | Title | Expected result |
## API
## Security
## Scenario coverage check
```

Each scenario title begins with its tag, for example `[NEG] Sign in with wrong password shows incorrect-credentials banner`.

## Rules

- Every scenario traces to its source: for an exploration report, a page, field, flow, data value, or observation; for a Jira source, an acceptance criterion, business rule, comment, or linked Confluence page.
- Write expected results as observable outcomes: a message, a URL, a value, a status code, or a state.
- No automation code. No selectors. That belongs to the automation stage.
- Keep it reviewable: a human should be able to scan the IDs, tags, and statuses in under a minute.
