# design-ai-workflow

An AI-assisted QA workflow that takes a web application from exploration to a verified set of automated UI tests. Each stage is handled by a dedicated AI skill, and the outputs of one stage feed the next.

## Purpose

Manual test design and test automation are slow, and it is easy to automate the wrong things. This workflow uses AI skills to:

- Understand the application under test before writing any tests.
- Turn that understanding into a structured site map and a set of test scenarios.
- Choose which scenarios are worth automating, based on a test strategy.
- Produce Playwright tests split into a **smoke** suite and a **regression** suite.
- Review the automation code, run it, and repair failing tests.

## Workflow

| # | Stage | Input | Output |
|---|-------|-------|--------|
| 1 | **Explore** the application | Target application | Observations about pages, flows, and states |
| 2 | **Site map** | Exploration results | Site map in JSON |
| 3 | **Test scenarios** | Site map | Scenarios covering the application's behavior |
| 4 | **Test strategy and selection** | Scenarios and strategy | Subset of scenarios chosen for UI automation |
| 5 | **Automation** | Selected scenarios | Playwright tests, tagged as smoke or regression |
| 6 | **Code review** | Automation code | Review findings, fixed before execution |
| 7 | **Run** | Automated tests | Pass/fail results |
| 8 | **Heal** | Failing tests | Repaired tests, using the healer skill |

Stages 1 through 3 focus on understanding and designing the tests. Stages 4 and 5 decide what gets automated and implement it. Stages 6 through 8 verify and maintain the suite.

## Test suites

- **Smoke:** A small set of critical-path checks that confirm the application is basically working. Run first and frequently.
- **Regression:** A broader set of selected scenarios that confirm existing behavior still works after changes.

Both suites are built from the same selected scenarios, so a scenario's coverage is defined once.

## Tools

- **Playwright** for UI test automation.
- **AI skills** for each stage of the workflow, including a **healer** skill for diagnosing and fixing failing tests.

## Status

The pipeline is implemented as skills in `.claude/skills/`, coordinated by the `qa-e2e` agent in `.claude/agents/`:

| Stage | Skill |
|---|---|
| Explore (Playwright MCP), scenarios, strategy | `qa-explore`, `qa-scenarios`, `qa-strategy` |
| Jira ticket as the test basis | `qa-jira-ticket` |
| Map Jira acceptance criteria onto the live app (Playwright test planner) | `qa-app-mapping`, agent `playwright-test-planner` |
| Verify expected results in the live app (Playwright MCP) | `qa-verify` |
| Automate | `qa-generate-test` (generate, run, fix loop) |
| Code review | `qa-code-review` |
| Coverage gaps | `qa-coverage-gap` |
| Heal failing tests | `qa-heal` |

The Playwright + TypeScript suite is in `e2e/` and its documents are in `doc/`. CI is in `.github/workflows/`:
`e2e.yml` runs the suites, and `qa-heal.yml` runs `qa-heal` when a run on `main` fails, then opens a **draft** pull request for a human to review. It needs the `ANTHROPIC_API_KEY` secret and the `QA_HEAL_ENABLED` variable set to `true`. Humans approve the scenarios, the strategy, defect candidates and every heal pull request.

## License

MIT. See [LICENSE](LICENSE).
