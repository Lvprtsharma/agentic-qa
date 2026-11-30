# Jira SB-3 - App Mapping

- Context: doc/jira-sb-3-context.md
- Generated: 2026-11-29 12:35 +0530
- Tooling: fallback `playwright` MCP server (`@playwright/mcp@0.0.86`, isolated profile, 1680x906). The `playwright-test` server could not start from the seed: `planner_setup_page` (project `seed`, seed file `seed/seed.spec.ts`) failed with `Failed to load config: Error: Cannot find module './auth/roles'` from `e2e/playwright.config.ts`. The e2e package is missing `auth/` (`roles.ts`, `auth.setup.ts`), `fixtures/`, `testData/`, `api/`, `utils/` and every page class except `pages/base/BasePage.ts`. Storage was cleared and each check started at https://qaplayground.com/bank/login, signed out. `browser_generate_locator` was not available; locators below are the `data-testid` values and roles read from the page.
- Result: as required 6, differently 0, not present 0, not observable 0
- Caveat on the result: the ticket gives each criterion as a heading only, with no expected result, message text or value. "Behaves as required" here means the app implements the behavior the heading names. The exact texts, routes and rules below are observed app behavior, not ticket requirements, and need product-owner confirmation (see Questions).

## Criteria

| AC | Criterion (as written) | Page / route | Status |
|---|---|---|---|
| AC1 | 1 – Login page display | `/bank/login` | Behaves as required |
| AC2 | 2 – Successful login | `/bank/login` -> `/bank/dashboard` | Behaves as required |
| AC3 | 3 – Invalid credentials | `/bank/login` | Behaves as required |
| AC4 | 4 – Mandatory field validation | `/bank/login` | Behaves as required |
| AC5 | 5 – Password visibility | `/bank/login` | Behaves as required |
| AC6 | 6 – Forgot Password navigation | `/bank/login` -> `/bank/forgot-password` | Behaves as required |

## Details

### AC1 Login page display

- Criterion: "1 – Login page display"
- Page: `/bank/login`, signed out (storage cleared). Document title "QA Playground - Master Automation Testing".
- Controls:
  - Page container | `getByTestId('bank-login-page')`
  - Title | `getByTestId('login-page-title')` (h1 "SecureBank")
  - Subtitle | paragraph "Sign in to your account"
  - Form | `getByTestId('login-form')` (role form, name "Sign in form"; `noValidate` is true)
  - Username | `getByTestId('login-username-input')` (role textbox "Username", id `login-username`, type text, placeholder "Enter username", autocomplete `username`, not `required`, no maxlength)
  - Password | `getByTestId('login-password-input')` (role textbox "Password", id `login-password`, type password, placeholder "Enter password", autocomplete `current-password`, not `required`, no maxlength)
  - Show/hide toggle | `getByRole('button', { name: 'Show password' })` (no data-testid)
  - Remember me | `getByRole('checkbox', { name: 'Remember me' })` (wrapper `getByTestId('login-remember-me-checkbox')`)
  - Sign In | `getByTestId('login-submit-btn')` (type submit, aria-label "Sign in to SecureBank", visible text "Sign In")
  - Forgot password | `getByTestId('forgot-password-link')` (text "Forgot password?", href `/bank/forgot-password`)
  - Test credentials panel | `getByTestId('test-credentials-panel')`, table `getByTestId('test-credentials-table')`, rows `getByTestId('credential-row')` (7 rows: standard_user, locked_user, frozen_user, overdraft_user, slow_user, error_user, admin_user, each with copy-username and copy-password buttons)
- Steps done: cleared storage, reloaded `/bank/login`, read the snapshot and the `data-testid` list.
- Observed: page text before the credentials panel: "SecureBank / Sign in to your account / Username / Password / Remember me / Sign In / Forgot password?". The password field is masked (type password) on load.
- Network: `GET /api/auth/get-session` 200 on load; prefetches of `/bank/forgot-password?_rsc=...` 200. Other requests are analytics.
- Console: none (0 errors, 0 warnings).
- Status: Behaves as required, because the page shows username, password and a sign-in control; the required element list is not defined by the ticket.

### AC2 Successful login

- Criterion: "2 – Successful login"
- Page: `/bank/login` -> `/bank/dashboard`
- Controls: Username | `getByTestId('login-username-input')`; Password | `getByTestId('login-password-input')`; Sign In | `getByTestId('login-submit-btn')`; Welcome | `getByTestId('dashboard-welcome-message')`; Sidebar user | `getByTestId('sidebar-user-info')`
- Steps done: entered `standard_user` and the published demo password, clicked Sign In, waited for "Welcome back".
- Observed: URL `https://qaplayground.com/bank/dashboard`; `dashboard-welcome-message` "Welcome back, Alex"; `sidebar-user-info` shows "standard_user". `localStorage['bank-app-v4'].state.currentUsername` is "standard_user". Opening `/bank/login` while signed in redirected to `/bank/dashboard`.
- Network: client-side only. No request is made on submit; the only app request is `GET /api/auth/get-session` 200 on page load.
- Console: none.
- Status: Behaves as required, because valid credentials sign the user in and open the dashboard.

### AC3 Invalid credentials

- Criterion: "3 – Invalid credentials"
- Page: `/bank/login`
- Controls: Error banner | `getByTestId('login-error-banner')` (role alert); Error text | `getByTestId('login-error-message')`; Dismiss | `getByRole('button', { name: 'Dismiss error' })` (no data-testid)
- Steps done (fresh page each time): (a) `standard_user` with wrong password `wrong_pass`, Enter; (b) unknown username `unknown_user` with the published password, Enter; (c) `Standard_User` (wrong case) with the published password, Enter.
- Observed: all three show "The username or password you entered is incorrect." and stay on `/bank/login`. The same message is used for a wrong password and an unknown username. The username is case-sensitive. After the error, the username keeps its value and the password field keeps its value (10 characters) - neither is cleared.
- Network: client-side only (no request on submit).
- Console: none.
- Status: Behaves as required, because invalid credentials are rejected with an error and the user stays on the login page.

### AC4 Mandatory field validation

- Criterion: "4 – Mandatory field validation"
- Page: `/bank/login`
- Controls: as AC3 (banner, message, dismiss). Inputs carry no `required` attribute and the form has `noValidate`, so validation is the app's own banner, not native browser validation.
- Steps done: (a) both empty, click Sign In; (b) then username filled, password empty, click Sign In; (c) fresh page, password only, Enter; (d) username of three spaces with a password, after dismissing the banner, click Sign In.
- Observed:
  - (a) Both empty: "Please enter your username."
  - (b) Password empty: "Please enter your password."
  - (c) Username empty: "Please enter your username."
  - (d) Whitespace-only username: "Please enter your username." (whitespace is treated as empty)
  - The banner does not clear when the user types: after (a), typing a username left "Please enter your username." visible until the next submit replaced it. The Dismiss error button removes the banner.
  - Only one message is shown at a time (username is checked first).
- Network: client-side only.
- Console: none.
- Status: Behaves as required, because empty mandatory fields block sign-in with a message.

### AC5 Password visibility

- Criterion: "5 – Password visibility"
- Page: `/bank/login`
- Controls: Toggle | `getByRole('button', { name: 'Show password' })`, which becomes `getByRole('button', { name: 'Hide password' })`; Password | `getByTestId('login-password-input')`
- Steps done: typed a password, clicked Show password, then Hide password.
- Observed: on load the input type is `password`. After "Show password" the type is `text` and the toggle's aria-label is "Hide password". After "Hide password" the type is `password` and the label is "Show password". The typed value is kept through both toggles. The toggle has no `aria-pressed` and no data-testid. Focus does not return to the password input after toggling.
- Network: client-side only.
- Console: none.
- Status: Behaves as required, because the password is masked by default and the user can show and hide it.

### AC6 Forgot Password navigation

- Criterion: "6 – Forgot Password navigation"
- Page: `/bank/login` -> `/bank/forgot-password`
- Controls: Link | `getByTestId('forgot-password-link')`; target page | `getByTestId('forgot-password-page')`, subtitle "Reset your password", form `getByTestId('forgot-password-form')`, email `getByTestId('forgot-email-input')` (label "Email address", placeholder "you@example.com"), submit `getByTestId('forgot-password-submit-btn')` ("Send Reset Link"), back link `getByTestId('back-to-login-link')` ("Back to Sign In", href `/bank/login`)
- Steps done: signed out, clicked "Forgot password?", read the page, clicked "Back to Sign In". The reset form was not submitted (the ticket names navigation only).
- Observed: URL `https://qaplayground.com/bank/forgot-password`; heading "SecureBank", subtitle "Reset your password", text "Enter the email address associated with your account and we'll send you a link to reset your password." "Back to Sign In" returned to `/bank/login`.
- Network: client-side route change (Next.js `_rsc` fetch of `/bank/forgot-password`, 200).
- Console: none.
- Status: Behaves as required, because the link opens the password reset page. Note: the earlier exploration recorded that `/bank/forgot-password` redirects to the dashboard when signed in; this run checked it signed out only.

## Questions for the product owner

| # | AC | Question |
|---|---|---|
| 1 | All | The criteria are headings with no expected results. May the observed behavior below be taken as the expected behavior, or are there specific texts and rules to test against? The ticket status is also `To Do` although development is reported as done; is the live demo the build under test? |
| 2 | AC1 | Which elements must the login page show? Is the on-page "Test credentials" panel (all usernames and passwords in plain text) and the "Remember me" checkbox part of this story? |
| 3 | AC2 | Is `/bank/dashboard` with "Welcome back, <first name>" the required landing page? Should an already signed-in user who opens `/bank/login` be redirected to the dashboard (observed)? |
| 4 | AC3 | Is "The username or password you entered is incorrect." the required text? Is one generic message for wrong password and unknown username required (observed)? Is the username meant to be case-sensitive (observed)? Should the password field be cleared after a failed attempt (observed: it is kept)? Is there an attempt limit or lockout? |
| 5 | AC4 | Are "Please enter your username." and "Please enter your password." the required texts? With both fields empty, should one message (observed: username only) or both be shown? Is whitespace-only input to be treated as empty (observed: yes)? Should the error clear when the user starts typing (observed: it stays until the next submit or until dismissed)? |
| 6 | AC5 | Is the password required to be masked by default with a Show/Hide toggle (observed), and are the accessible names "Show password" / "Hide password" required? Should the toggle expose its state (for example `aria-pressed`)? |
| 7 | AC6 | Is `/bank/forgot-password` ("Reset your password") the required target? Is the reset form itself (send link, email validation) in scope for SB-3, or a separate story? Is "Back to Sign In" part of this criterion? |
| 8 | - | The description ends with an empty bullet. Was content meant to go there? |

## Not covered by the ticket

- Published roles other than `standard_user`: `locked_user` ("Locked account"), `frozen_user`, `overdraft_user`, `slow_user`, `error_user`, `admin_user`. Their sign-in behavior (for example the locked-account message) was not exercised in this run and no criterion mentions it.
- "Remember me" checkbox: present on the page, behavior not specified and not exercised.
- Sign-out and session expiry, and session persistence across reload or a new tab.
- Protected routes when signed out: observed that `/bank/dashboard` redirects to `/bank/login` with storage cleared.
- Signed-in access to `/bank/login` (observed redirect to dashboard) and to `/bank/forgot-password` (exploration recorded a redirect to dashboard).
- Keyboard submit: Enter in the password field submits the form (observed during AC3 and AC4).
- Dismiss error button on the banner.
- Loading state while signing in (none seen for `standard_user`; `slow_user` not exercised).
- Copy buttons in the test credentials panel.
- Field length limits (no maxlength on either input) and special characters.
- Security: credentials are checked in the browser with no server request; a published password table is shown on the page. These are properties of the demo, not items in this ticket.
