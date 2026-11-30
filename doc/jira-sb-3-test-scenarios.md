# Jira SB-3 - Test Scenarios

- Source: doc/jira-sb-3-context.md (ticket SB-3, "Authenticate users using username and password.") and doc/jira-sb-3-app-mapping.md (live app, 2026-11-29)
- Ticket tag for automation: `@SB-3`. Every ID carries the prefix `SB-3-`.
- Basis decision (user, 2026-11-29): the ticket's acceptance criteria are headings only, so the observed app behavior recorded in the app mapping is used as the expected result. The product-owner questions are kept open as assumptions (see "Open assumptions"). If the product owner answers one differently, the affected scenarios change and the mismatch becomes a defect candidate.
- Legend: type tag in each title, priority P1-P3, status Ready / Verify / Defect candidate (see Legend).
- Status of this file: approved, all 25 scenarios as written (approval "Approve all 25" given by the user in a question dialog and relayed by the qa-e2e coordinator, 2026-11-29). Jira: the first comment attempt was denied by the Claude Code permission system; on the user's instruction it was retried once and succeeded. Scenario titles posted to SB-3 as comment 10000 (2026-11-29 12:55 +0530), then SB-3 moved to `TC Creation In Progress` (transition 2, "In Test Cases Creation").

## Summary counts

| Tag | P1 | P2 | P3 | Total |
|---|---|---|---|---|
| [POS] | 3 | 3 | 3 | 9 |
| [NEG] | 3 | 3 | 0 | 6 |
| [EDGE] | 0 | 0 | 5 | 5 |
| [API] | 0 | 0 | 0 | 0 |
| [SEC] | 0 | 3 | 2 | 5 |
| Total | 6 | 9 | 10 | 25 |

Status: Ready 25, Verify 0, Defect candidate 0. (5 moved from Verify to Ready after qa-verify, doc/jira-sb-3-verification-2026-11-29-1257.md, approved 2026-11-29.)

## Legend

| Tag | Meaning |
|---|---|
| `[POS]` | Positive: valid input, expected success path |
| `[NEG]` | Negative: invalid input, failure handling, rejected actions |
| `[EDGE]` | Edge: boundaries, empty or extreme values, unusual state, timing |
| `[API]` | API: request/response contract at the service layer |
| `[SEC]` | Security: authentication, authorization, injection, data exposure, session handling |

| Priority | Meaning |
|---|---|
| `P1` | Critical. Smoke suite. Blocks release if failing. |
| `P2` | Important. Regression suite. |
| `P3` | Extended. Full regression or on demand. |

| Status | Meaning |
|---|---|
| `Ready` | Expected result observed in the app mapping run (AC named in Trace) |
| `Verify` | Not yet observed. `qa-verify` confirms it before automation |
| `Defect candidate` | Observed behavior conflicts with the ticket |

## Preconditions and test data

- App: https://qaplayground.com/bank/ (route `login` for sign-in, `forgot-password` for reset, `dashboard` after sign-in).
- Default precondition "signed out": the scenario starts with an empty session (no `bank-app-v4` session, `localStorage` and `sessionStorage` cleared) on `/bank/login`.
- Precondition "signed in": the saved `standard_user` session, landing on `/bank/dashboard`.
- Test users (published on the login page, Test credentials panel; only these are used):
  - `standard_user` / published password `bank_sauce` - full access. Display name on the dashboard: "Alex".
  - `locked_user` / published password `bank_sauce` - "Locked account".
- Invalid data: wrong password `wrong_pass`; unknown username `unknown_user`; wrong-case username `Standard_User`; whitespace username of three spaces; long username of 256 characters `a`.
- Security payloads (non-executing, asserted as text, no dialogs): `<b>sb3</b>` and `' OR '1'='1`.
- Observed messages (app mapping):
  - Incorrect credentials: "The username or password you entered is incorrect."
  - Username required: "Please enter your username."
  - Password required: "Please enter your password."
  - Dashboard welcome: "Welcome back, Alex"
  - Reset page subtitle: "Reset your password"
- Sign-in is client-side: no request is made on submit (app mapping, Network). The only app request is `GET /api/auth/get-session` on page load.

## Login (AC1 to AC5)

| ID | Priority | Status | Title | Expected result | Trace |
|---|---|---|---|---|---|
| SB-3-LOGIN-001 | P1 | Ready | [POS] Login page shows the SecureBank sign-in form with username, password, Sign In and Forgot password link | Signed out on `/bank/login`: heading "SecureBank", text "Sign in to your account", a Username field (placeholder "Enter username"), a Password field (placeholder "Enter password"), a "Sign In" button and a "Forgot password?" link are visible | AC1; A1, A2 |
| SB-3-LOGIN-002 | P1 | Ready | [POS] Sign in with standard_user lands on the dashboard with the welcome message | After entering `standard_user` and its published password and clicking Sign In: URL is `/bank/dashboard`, "Welcome back, Alex" is shown, the sidebar shows "standard_user" | AC2; A1, A3 |
| SB-3-LOGIN-003 | P3 | Ready | [POS] Pressing Enter in the password field submits the sign-in form | With valid credentials, pressing Enter in Password signs in and opens `/bank/dashboard` with "Welcome back, Alex" | AC2 (mapping: keyboard submit) |
| SB-3-LOGIN-004 | P3 | Ready | [EDGE] Signed-in user opening the login page is redirected to the dashboard | Precondition signed in. Opening `/bank/login` ends on `/bank/dashboard` | AC2; A3 |
| SB-3-LOGIN-005 | P1 | Ready | [NEG] Sign in with a wrong password shows the incorrect-credentials error and stays on login | `standard_user` + `wrong_pass`: error banner "The username or password you entered is incorrect.", URL stays `/bank/login` | AC3; A4 |
| SB-3-LOGIN-006 | P2 | Ready | [NEG] Username in the wrong case is rejected as incorrect credentials | `Standard_User` + published password: "The username or password you entered is incorrect.", URL stays `/bank/login` | AC3; A4 (case-sensitive) |
| SB-3-LOGIN-007 | P3 | Ready | [EDGE] Username and password values are kept after a failed sign-in | After a failed sign-in with `standard_user` + `wrong_pass`, Username still holds "standard_user" and Password still holds the 10-character value entered | AC3; A4 (password not cleared) |
| SB-3-LOGIN-008 | P1 | Ready | [NEG] Submitting with both fields empty shows the username-required message | Both empty, Sign In: "Please enter your username.", only one message shown, URL stays `/bank/login` | AC4; A5 |
| SB-3-LOGIN-009 | P2 | Ready | [NEG] Submitting with only the username empty shows the username-required message | Password filled, username empty, submit: "Please enter your username.", URL stays `/bank/login` | AC4; A5 |
| SB-3-LOGIN-010 | P1 | Ready | [NEG] Submitting with only the password empty shows the password-required message | Username `standard_user`, password empty, Sign In: "Please enter your password.", URL stays `/bank/login` | AC4; A5 |
| SB-3-LOGIN-011 | P3 | Ready | [EDGE] Whitespace-only username is treated as empty | Username of three spaces + published password, Sign In (no banner shown beforehand): "Please enter your username.", URL stays `/bank/login` | AC4; A5 |
| SB-3-LOGIN-012 | P3 | Ready | [EDGE] Required-field message stays visible while typing and changes on the next submit | After "Please enter your username." is shown, typing `standard_user` leaves that message visible; clicking Sign In with password empty replaces it with "Please enter your password." | AC4; A5 (error does not clear on input) |
| SB-3-LOGIN-013 | P3 | Ready | [POS] Dismiss error removes the login error banner | With an error banner shown, clicking "Dismiss error" removes the banner; the entered values stay | AC3, AC4 (mapping: dismiss control) |
| SB-3-LOGIN-014 | P2 | Ready | [POS] Password is masked by default | On page load the Password field is a masked password input and the toggle is labelled "Show password" | AC5; A6 |
| SB-3-LOGIN-015 | P2 | Ready | [POS] Show password reveals the typed password and the toggle changes to Hide password | After typing a password and clicking "Show password", the typed value is shown as plain text and the toggle is labelled "Hide password" | AC5; A6 |
| SB-3-LOGIN-016 | P2 | Ready | [POS] Hide password masks the password again and keeps the typed value | After Show then "Hide password", the field is masked again, the toggle reads "Show password", and the value is unchanged | AC5; A6 |
| SB-3-LOGIN-017 | P2 | Ready | [NEG] Locked user cannot sign in | `locked_user` + published password: error banner "Your account has been suspended. Please contact support.", URL stays `/bank/login`, no session is set (`currentUsername` stays empty) (verified 2026-11-29) | AC2, AC3 (mapping: not covered by ticket, role published on the page); A4 |
| SB-3-LOGIN-018 | P3 | Ready | [EDGE] Very long username is rejected without breaking the form | 256-character username + published password: "The username or password you entered is incorrect.", URL stays `/bank/login`, the field keeps all 256 characters, no horizontal overflow of the login card or page, Sign In stays enabled (verified 2026-11-29) | AC3 (mapping: no maxlength) |

Open assumptions for this module: A1 to A6 (see "Open assumptions").

## Forgot password (AC6)

| ID | Priority | Status | Title | Expected result | Trace |
|---|---|---|---|---|---|
| SB-3-FORGOT-001 | P1 | Ready | [POS] Forgot password link opens the reset password page | Signed out, clicking "Forgot password?" opens `/bank/forgot-password` showing "Reset your password", an "Email address" field and a "Send Reset Link" button | AC6; A7 |
| SB-3-FORGOT-002 | P3 | Ready | [POS] Back to Sign In returns from the reset page to the login page | On `/bank/forgot-password`, clicking "Back to Sign In" opens `/bank/login` with the sign-in form | AC6; A7 |

Open assumptions for this module: A7. The reset form itself (email validation, sending the link) is out of scope for SB-3 until A7 is answered, so this module has no input to test with [NEG] or [SEC] cases.

## API

No `[API]` scenarios. Sign-in, validation and the password toggle make no request (app mapping, Network: "client-side only"). The only app request, `GET /api/auth/get-session` on page load, is not named by any criterion. Client-side rules are covered as UI and state checks above.

## Security

| ID | Priority | Status | Title | Expected result | Trace |
|---|---|---|---|---|---|
| SB-3-SEC-001 | P2 | Ready | [SEC] Unknown username gets the same error as a wrong password, so usernames are not revealed | `unknown_user` + published password shows exactly "The username or password you entered is incorrect.", the same text as SB-3-LOGIN-005 | AC3; A4 |
| SB-3-SEC-002 | P2 | Ready | [SEC] Opening the dashboard while signed out redirects to the login page | Precondition signed out. Opening `/bank/dashboard` ends on `/bank/login` showing "Sign in to your account" | AC2 ("securely access"; mapping: protected route) |
| SB-3-SEC-003 | P3 | Ready | [SEC] Markup in the username is not rendered as HTML and sign-in is rejected | Username `<b>sb3</b>` + published password: "The username or password you entered is incorrect."; the error text contains no markup; no `b` element is created on the page; the username field keeps the literal text `<b>sb3</b>`; no dialog opens (verified 2026-11-29) | AC3 |
| SB-3-SEC-004 | P2 | Ready | [SEC] SQL-style payload in the username does not sign in | Username and password `' OR '1'='1`: "The username or password you entered is incorrect.", URL stays `/bank/login`, no session is set (verified 2026-11-29) | AC3 |
| SB-3-SEC-005 | P3 | Ready | [SEC] Signing in does not store the entered password in the session state | Sign-in adds only `currentUsername` ("standard_user") and writes the entered password nowhere else: the places in browser storage that hold the password are the same before and after sign-in (only the seeded `bank-app-v4.state.users.<name>.password` entries), and it is not in `sessionStorage` or cookies. The seeded plain-text passwords of the published demo users were reviewed and accepted as demo design by the user on 2026-11-29 (no defect) (verified 2026-11-29) | AC2 ("securely access") |

## Open assumptions

These are the product-owner questions from the app mapping. Per the user's decision they stay open; the scenarios assume the observed behavior shown in the "Assumed" column.

| # | AC | Question (open) | Assumed for now | Scenarios affected |
|---|---|---|---|---|
| A1 | All | The criteria are headings only. Are there specific texts and rules, or is the observed behavior the requirement? Ticket status is `To Do` although development is reported done; is the live demo the build under test? | Observed behavior is the requirement; the live demo is the build under test | All |
| A2 | AC1 | Which elements must the login page show? Are the plain-text Test credentials panel and "Remember me" part of this story? | Title, subtitle, Username, Password, Sign In and Forgot password link are required; Test credentials panel and Remember me are not tested here | SB-3-LOGIN-001 |
| A3 | AC2 | Is `/bank/dashboard` with "Welcome back, <first name>" the required landing page? Should a signed-in user opening `/bank/login` be redirected? | Yes to both, as observed | SB-3-LOGIN-002, SB-3-LOGIN-003, SB-3-LOGIN-004 |
| A4 | AC3 | Is "The username or password you entered is incorrect." the required text? Is one generic message required? Is the username case-sensitive? Should the password be cleared after a failure? Is there an attempt limit or lockout? | Text as observed; one generic message; case-sensitive; password kept; no attempt limit tested | SB-3-LOGIN-005, -006, -007, -017, SB-3-SEC-001 |
| A5 | AC4 | Are "Please enter your username." and "Please enter your password." the required texts? With both empty, one message or two? Is whitespace-only empty? Should the error clear when the user types? | Texts as observed; one message (username first); whitespace is empty; error stays until the next submit or dismiss | SB-3-LOGIN-008 to SB-3-LOGIN-012 |
| A6 | AC5 | Are the names "Show password" / "Hide password" required? Should the toggle expose its state (for example `aria-pressed`)? | Names as observed; no `aria-pressed` expected | SB-3-LOGIN-014 to SB-3-LOGIN-016 |
| A7 | AC6 | Is `/bank/forgot-password` the required target? Is the reset form in scope for SB-3? | Target as observed; reset form out of scope | SB-3-FORGOT-001, SB-3-FORGOT-002 |
| A8 | - | The description ends with an empty bullet. Was content meant to go there? | Nothing intended | None |

## Scenario coverage check

| AC | Criterion | Scenarios |
|---|---|---|
| AC1 | 1 – Login page display | SB-3-LOGIN-001 |
| AC2 | 2 – Successful login | SB-3-LOGIN-002, -003, -004, -017, SB-3-SEC-002, SB-3-SEC-005 |
| AC3 | 3 – Invalid credentials | SB-3-LOGIN-005, -006, -007, -013, -017, -018, SB-3-SEC-001, -003, -004 |
| AC4 | 4 – Mandatory field validation | SB-3-LOGIN-008 to -013 |
| AC5 | 5 – Password visibility | SB-3-LOGIN-014, -015, -016 |
| AC6 | 6 – Forgot Password navigation | SB-3-FORGOT-001, -002 |

- Every criterion has at least one P1 or P2 scenario. AC1, AC2, AC3, AC4 and AC6 have a P1 scenario; AC5 is P2 (masking is covered at P2 because no P1 rule depends on it).
- Login accepts input and has [POS], [NEG], [EDGE] and [SEC] scenarios (SEC in the Security section). Forgot password has no in-scope input (A7).
- IDs are unique; every title starts with one type tag.
- No destructive scenario: none changes shared seed data. All run in a fresh browser context.
- Not included, outside the ticket: Remember me, sign-out, session expiry, other published roles beyond `locked_user`, the reset form, the Test credentials copy buttons.
