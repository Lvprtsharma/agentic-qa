---
name: qa-coverage-gap
description: Find coverage gaps by comparing the test scenarios markdown (doc/<project>-test-scenarios.md) with the automated Playwright specs and the last HTML test run (e2e/playwright-report/index.html). Writes a dated gap report to doc/<project>-coverage-gap-YYYY-MM-DD-HHMM.md. When gaps are found and the run is trustworthy, creates one labelled Jira ticket per module with gaps. Use when asked which scenarios are not automated, not run, failing or skipped, for a coverage gap check, or to ticket coverage gaps in Jira.
---

# qa-coverage-gap

Show which test scenarios are not covered by a passing automated test, and why. The comparison is done by a script so the counts are exact. Your job is to run it, check the output, and summarize it.

## Inputs

- Scenarios: `doc/<project>-test-scenarios.md` (from `qa-scenarios`). Jira scenario files, `doc/jira-<key>-test-scenarios.md`, are checked too (see Step 4).
- Automated tests: `e2e/tests/**/*.spec.ts`. A test is linked to a scenario when its title starts with the scenario ID, for example `LOGIN-001 [POS] ...`.
- Last run: `e2e/playwright-report/index.html`. Playwright embeds the run data in this file as a base64 zip. The script reads it directly, so no test run is needed.

## Procedure

1. Run the script from the repo root (it also infers the root from its own location, so any directory works). Use the default project name unless the user names another:

   ```bash
   python3 .claude/skills/qa-coverage-gap/scripts/coverage_gap.py --project securebank
   ```

   Options: `--title` (heading name), `--report <html>` (another report), `--scenarios`, `--specs`, `--out-dir`.
2. Read the file it prints. Check the warnings at the top of the report. A stale or partial report changes what the gaps mean.
   - Orphan test IDs that start with a Jira key (for example `SB-123-LOGIN-001`), or that appear in a `doc/jira-<key>-test-scenarios.md`, are not orphans. They belong to that ticket and are checked in Step 4. Report them under their ticket, not as orphans.
3. Reply with a short summary: the scenario count, the coverage percentage, the counts for each gap type, the critical P1 gaps, and the output file path (absolute). Name the next skill for each gap type: `qa-generate-test` for Not automated, `qa-verify` for automated scenarios still marked `Verify`, and `qa-heal` for Failing or Flaky.
4. Do not edit scenarios, specs, or the report. This skill only reports. If the user wants gaps fixed, that is a separate step (automation or a new test run).
5. If the report has gaps, run the Jira step below. If it has no gaps, skip it and say so.

## Step 4: Jira scenario files (run and review)

Run this for every `doc/jira-<key>-test-scenarios.md` in `doc/`, or only for the key the user names. The default run covers SecureBank only, so this step is the only place the Jira files are checked.

1. **Run the gap script per file.** The project name is the file's stem without `-test-scenarios`:

   ```bash
   python3 .claude/skills/qa-coverage-gap/scripts/coverage_gap.py --project jira-<key> --title "Jira <KEY>"
   ```

   Each run writes its own report, `doc/jira-<key>-coverage-gap-YYYY-MM-DD-HHMM.md`.

2. **Review the scenarios file.** Read the file and run these checks. Do not edit the file.
   - **Duplicate IDs:** `grep -oE '^\| [A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+' doc/jira-<key>-test-scenarios.md | sort | uniq -d` must print nothing. A duplicate is a blocker.
   - **ID format:** every ID starts with the ticket key, for example `SB-123-LOGIN-001`. A bare module ID such as `LOGIN-001` is a review item: rename it to avoid collisions.
   - **Collision with SecureBank:** list the IDs that also appear in `doc/securebank-test-scenarios.md`, and the IDs that already appear in `e2e/tests` titles for a different behavior (`grep -rhoE "[A-Z][A-Z0-9]*(-[A-Z0-9]+)*-[0-9]+ \[" e2e/tests`). A collision is a blocker for automation: `qa-generate-test` stops on it, and the Jira ID must be renamed in its file.
   - **Tags:** every scenario title carries a legend tag from the file's own legend (`[POS]`, `[NEG]`, `[EDGE]`, `[API]`, `[SEC]`, and any others it defines). List the titles without one.
   - **Source:** the file header names the same ticket key as the filename. A mismatch is a blocker.
   - **Expected results:** a `Ready` scenario must quote the ticket line that states its expected value. List each `Ready` row that has no such citation. These are review items, not blockers.
   - **Gap summary:** the counts from the file's own gap report.

3. **Report per file.** Blockers first (duplicate IDs, collisions, source mismatch), then review items (missing tags, uncited `Ready` rows), then the gap counts. Give the file path and the gap report path for each file.

## Step 5: Jira tickets for gaps (only when gaps are found)

Run this step only when all of these hold:

- The report lists at least one gap in the Gaps by type section, the critical P1 list, or the Not automated list. Orphan test IDs alone are not a gap; report them only.
- The report has no warning at the top about a stale or partial run, and the run is not one where every test is skipped. A report with 0 passing and every automated test skipped means the run did not execute, so do not ticket it. Say that the tests need a real run first (`qa-heal` or a fresh `npx playwright test`).
- The user has named the Jira project, or the default `SB` (Secure_Bank) is used.

If any of these fails, do not create tickets. Report which condition failed.

1. **Resolve the site and project.** Call `mcp__jira__getAccessibleAtlassianResources` for the `cloudId`. Confirm the project key exists with `mcp__jira__getVisibleJiraProjects`. If it does not, stop and list the visible keys.
2. **One ticket per module with gaps.** Group the gap rows by module (the ID prefix, for example `LOGIN`; for a key-prefixed Jira ID such as `SB-123-LOGIN-001`, the part after the key), per source: the SecureBank report and each Jira report are grouped separately. Create one Task per module per source. Do not create one ticket per scenario.
3. **Check for an open ticket first.** For each module, run `mcp__jira__searchJiraIssuesUsingJql` with `project = <KEY> AND labels = "qa-coverage-gap" AND labels = "qa-source-<source>" AND labels = "qa-module-<module>" AND statusCategory != Done`. The source is `securebank` or the Jira key in lowercase, for example `jira-sb-123`. If an open ticket exists, do not create a second one. Add one comment to it with the current gap list (`mcp__jira__addCommentToJiraIssue`), and list that key as "updated" in the report.
4. **Create the ticket.** For a module with no open ticket, call `mcp__jira__createJiraIssue` with:
   - `projectKey`: the project key. `issueTypeName`: `Task`. `contentFormat`: `markdown`.
   - `summary`: `[QA gap] <MODULE>: <N> scenarios without a passing test`.
   - `description`: a table with ID, priority, status, gap type and title for each gap row, the report file path, and the run date. No emoji.
   - `additional_fields`: `{"labels": ["qa-coverage-gap", "qa-source-<source>", "qa-module-<module lowercase>"]}`.
   - For a Jira source, the summary starts with `[QA gap][<source KEY>]` so it is clear which ticket the scenarios came from.
   Call it once per module. If a call fails, report the error and stop. Do not retry in a loop.
5. **Report.** List each ticket key with its URL, whether it was created or updated, and the module. The final message must also say that the Atlassian connection used the v1 endpoint, if the Jira tool warned about it.

Jira writes in this skill are limited to creating module Tasks with the labels above and adding a comment to an open ticket with the same labels. Do not change status, assignee, or priority. Do not edit the report to add ticket keys; list them in the final message.

## Gap types

| Gap | Meaning |
|---|---|
| Not automated | No test title carries the scenario ID |
| Automated, not in last run | A test exists but the HTML report does not include it |
| Skipped in last run | Reported as skipped |
| Failing in last run | Reported as failed |
| Flaky in last run | Passed only after a retry |

Also reported: P1 scenarios without a passing test, automated scenarios still marked `Verify`, and automated test IDs that match no scenario (orphans).

## Rules

- Count coverage only from passing tests. A scenario with a test that was skipped or never run is not covered.
- Use the file name pattern from the script: `doc/<project>-coverage-gap-YYYY-MM-DD-HHMM.md`. Each run writes a new file and keeps the old ones.
- If the script fails because the scenarios file is missing, stop and tell the user to run `qa-scenarios` first.
- If the report is missing, the script still runs and treats every automated test as not run. Say so in the summary.
- Do not ticket gaps from a report that was not produced by a real run. Its gaps would be noise.
