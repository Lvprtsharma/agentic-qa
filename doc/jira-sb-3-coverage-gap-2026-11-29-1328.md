# Jira SB-3 - Coverage Gap Report

- Generated: 2026-11-29 13:28 (local time)
- Scenarios: `doc/jira-sb-3-test-scenarios.md`
- Automated tests: `e2e/tests` (3 spec files, 29 tests with IDs)
- Test results: `e2e/playwright-report/index.html`, run started 2026-11-29 13:23, 76 test entries

## Summary

| Metric | Count |
|---|---|
| Scenarios | 25 |
| Automated (a test title carries the scenario ID) | 25 |
| Passing in last run | 25 |
| Failing in last run | 0 |
| Flaky in last run | 0 |
| Skipped in last run | 0 |
| Automated, not in last run | 0 |
| Not automated | 0 |
| Automated but expected result still `Verify` | 0 |
| P1 scenarios without a passing test | 0 |
| Automated tests with no matching scenario ID | 1 |
| Coverage (passing / scenarios) | 25/25 (100.0%) |

## Coverage by module

| Module | Scenarios | P1 | Automated | Passing | Failing / flaky | Skipped / not run | Not automated | Coverage |
|---|---|---|---|---|---|---|---|---|
| SB-3-LOGIN | 18 | 5 | 18 | 18 | 0 | 0 | 0 | 100% |
| SB-3-FORGOT | 2 | 1 | 2 | 2 | 0 | 0 | 0 | 100% |
| SB-3-SEC | 5 | 0 | 5 | 5 | 0 | 0 | 0 | 100% |

## Critical gaps (P1 without a passing test)

None.

## Gaps by type

### Failing in last run (0)

None.

### Flaky in last run (0)

None.

### Skipped in last run (0)

None.

### Automated, not in last run (0)

None.

### Not automated (0)

None.

## Automated tests with no matching scenario

| ID | Spec location | Title |
|---|---|---|
| SB-3 | `e2e/tests/features/forgot-password/sb-3-forgot-password.spec.ts:8` | SB-3 Forgot password navigation, signed out |
| SB-3 | `e2e/tests/features/login/sb-3-login-security.spec.ts:9` | SB-3 Login security, signed out |
| SB-3 | `e2e/tests/features/login/sb-3-login.spec.ts:16` | SB-3 Login, signed out |
| SB-3 | `e2e/tests/features/login/sb-3-login.spec.ts:244` | SB-3 Login, signed in |

These IDs do not exist in the scenarios file. Either add them to the scenarios or rename the test titles to the scenario IDs.

## Recommended next steps

1. Reconcile the orphan test IDs with the scenarios file.
