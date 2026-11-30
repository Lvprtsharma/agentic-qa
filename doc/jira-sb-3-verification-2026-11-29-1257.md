# Jira SB-3 - Verification Report

- Generated: 2026-11-29 12:57 +0530
- Scenarios file: doc/jira-sb-3-test-scenarios.md
- Strategy: doc/jira-sb-3-test-strategy.md (approved). Selected: the 5 `Explore first` scenarios.
- Browser: `@playwright/mcp` fallback (`playwright` server, isolated profile, 1680x906). The `playwright-test` server could not start from the seed: `planner_setup_page` (project `seed`, `seed/seed.spec.ts`) failed with `Failed to load config: Error: Cannot find module './auth/roles'`, because the e2e framework is not yet built. Every scenario started from cleared `localStorage` and `sessionStorage` on https://qaplayground.com/bank/login, signed out.
- Test users: published users from the login page's Test credentials panel only (`standard_user`, `locked_user`). Passwords are not copied into this report.
- Result: confirmed 4, corrected 0, defect candidates 1, re-layer 0, not observable 0, skipped 0

## Proposed changes

Not applied. Awaiting approval.

| ID | Before | Outcome | Proposed status | Proposed expected result |
|---|---|---|---|---|
| SB-3-LOGIN-017 | Verify | Confirmed | Ready | `locked_user` + its published password: error banner "Your account has been suspended. Please contact support.", URL stays `/bank/login`, no session is set (`currentUsername` stays empty) |
| SB-3-LOGIN-018 | Verify | Confirmed | Ready | 256-character username + published password: "The username or password you entered is incorrect.", URL stays `/bank/login`, the field keeps all 256 characters, no horizontal overflow of the login card or page, Sign In stays enabled |
| SB-3-SEC-003 | Verify | Confirmed | Ready | Username `<b>sb3</b>` + published password: "The username or password you entered is incorrect."; the error text contains no markup; no `b` element is created on the page; the username field keeps the literal text `<b>sb3</b>`; no dialog opens |
| SB-3-SEC-004 | Verify | Confirmed | Ready | Username and password `' OR '1'='1`: "The username or password you entered is incorrect.", URL stays `/bank/login`, no session is set |
| SB-3-SEC-005 | Verify | Defect candidate | Defect candidate | Expected (unchanged): the session state in `localStorage` (`bank-app-v4`) holds the username but not the password. Observed: sign-in writes only `currentUsername`, but `bank-app-v4.state.users.<username>.password` holds the plain-text password of every published user (7 of 7), already present on the signed-out login page before any sign-in. See Evidence. Needs human confirmation; not confirmed here |

## Evidence

### SB-3-LOGIN-017 Locked user cannot sign in

- Steps run: cleared storage, opened `/bank/login`, entered `locked_user` and its published password, clicked Sign In.
- Observed text: "Your account has been suspended. Please contact support." in `login-error-banner` / `login-error-message` (role alert, above the form).
- URL: `https://qaplayground.com/bank/login`. `bank-app-v4.state.currentUsername`: null.
- Extra observation (same session, after dismissing the banner): `locked_user` with the wrong password `wrong_pass` shows "The username or password you entered is incorrect." So the suspended status is revealed only after a correct password; it does not let a visitor learn the account state from the username alone.
- Network: no request on submit. Only `GET /api/auth/get-session` 200 on page load and `GET /bank/forgot-password?_rsc=...` 200 prefetches.
- Console: none.
- Note: this text differs from the generic AC3 message. The ticket names no locked-account rule, so this is recorded as observed behavior (assumption A4 covers attempt limits and lockout; see Notes for review).

### SB-3-LOGIN-018 Very long username is rejected without breaking the form

- Steps run: cleared storage, opened `/bank/login`, entered a username of exactly 256 `a` characters and the published password, clicked Sign In. (A first attempt used 255 characters by mistake; it gave the same result and was repeated with 256.)
- Observed text: "The username or password you entered is incorrect." in `login-error-message`.
- Values: username field length 256 (not truncated; no maxlength); `login-card` scrollWidth not greater than clientWidth; document has no horizontal overflow; Sign In enabled and visible.
- URL: `https://qaplayground.com/bank/login`
- Network: no request on submit.
- Console: none.
- Strategy note: the behavior is the same message as SB-3-LOGIN-005 plus a layout check. The strategy said to consider `Drop` if verify showed only the LOGIN-005 message; the layout and no-truncation observations are the unique part, so `Ready` is proposed and the drop question is left to the strategy re-run.

### SB-3-SEC-003 Markup in the username is not rendered as HTML and sign-in is rejected

- Steps run: cleared storage, opened `/bank/login`, counted `b` elements (0), entered `<b>sb3</b>` as username and the published password, clicked Sign In.
- Observed text: "The username or password you entered is incorrect." The message element's HTML is exactly that text, with no markup.
- Values: `b` elements on the page after submit: 0. Username field value: `<b>sb3</b>` (literal).
- Dialogs: none opened.
- URL: `https://qaplayground.com/bank/login`
- Network: no request on submit.
- Console: no errors or warnings.

### SB-3-SEC-004 SQL-style payload in the username does not sign in

- Steps run: cleared storage, opened `/bank/login`, entered `' OR '1'='1` in both username and password, clicked Sign In.
- Observed text: "The username or password you entered is incorrect."
- URL: `https://qaplayground.com/bank/login`. `currentUsername`: null.
- Network: no request on submit (across all page loads in this run, the only app requests were `GET /api/auth/get-session` 200 and the `forgot-password` prefetches).
- Console: none.

### SB-3-SEC-005 Signing in does not store the entered password in the session state

- Steps run:
  1. Cleared storage, opened `/bank/login`, signed in as `standard_user` with its published password, waited for "Welcome back".
  2. Searched every `localStorage` and `sessionStorage` value (parsed as JSON) and `document.cookie` for the entered password string. Recorded only the paths, not the value.
  3. Cleared storage, reopened `/bank/login` signed out, and read the seeded state again.
- Observed after sign-in:
  - `bank-app-v4.state.currentUsername`: "standard_user".
  - The entered password string was found at 6 paths: `bank-app-v4.state.users.<name>.password` for `standard_user`, `locked_user`, `frozen_user`, `overdraft_user`, `slow_user` and `error_user` (the six users that share that published password).
  - `state.users` is an object keyed by username with 7 entries (the six above and `admin_user`); each entry has the fields `username`, `password`, `role`, `status`, `profile`.
  - Not found in `sessionStorage` or cookies.
- Observed signed out, before any sign-in: `bank-app-v4` already exists with `currentUsername` null and all 7 users carrying a non-empty plain-text `password` field.
- Conclusion: the sign-in step itself writes only the username to the session (`currentUsername`). But the same `localStorage` entry (`bank-app-v4`) holds every user's password in plain text at all times, readable by any script on the origin. The scenario's expected result ("holds the username ... but not the password value entered on the form") is not met for `bank-app-v4` as a whole.
- Why a defect candidate and not a corrected expectation: the ticket's story is to "securely access my banking account", and storing plain-text credentials in browser storage conflicts with that. Under the Jira rule, a conflict with the ticket is a defect candidate. Mitigating context for the reviewer: SecureBank is a public demo that keeps all data in the browser, and the same passwords are published on the login page.
- Options for the human reviewer (pick one; none applied):
  1. Confirm as a defect: keep the expected result, automate as `@defect-check` wrapped in `test.fail(...)` per CLAUDE.md.
  2. Reject as a defect (demo by design): narrow the scenario to "sign-in adds only `currentUsername` to the session state and does not write the entered password anywhere else", which was observed, and mark it `Ready`. This changes the expected result, so it needs explicit approval.
- Network: no request on submit.
- Console: none.

## Skipped

None. No selected scenario was `Isolated env only` or needed more than one browser session.

## Notes for review

- SB-3-LOGIN-017: the locked-account message is specific ("suspended"), while invalid credentials use a generic message. It is shown only with the correct password. Whether a locked account should get its own message is a product question related to assumption A4; it is not raised as a defect candidate because the ticket defines no locked-account rule.
- After approval, re-run `qa-strategy` for the changed IDs only: SB-3-LOGIN-017, SB-3-LOGIN-018, SB-3-SEC-003, SB-3-SEC-004 (Explore first to Automate now) and SB-3-SEC-005 (depends on the reviewer's choice: `@defect-check` with `test.fail(...)`, or Ready with the narrowed expected result).
