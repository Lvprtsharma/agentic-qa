# Jira SB-3 - Ticket context

- Source: https://amantestlab16.atlassian.net/browse/SB-3
- Type / status / priority / labels / components: Story / To Do / Medium / none / none
- Assignee: unassigned. Reporter: project reporter (name not copied).
- Created: 2026-11-29 12:22 +0530. Updated: 2026-11-29 12:24 +0530.
- Fetched: 2026-11-29 (description read in both markdown and ADF form; both identical)
- Confluence pages followed: none
- Confluence pages not readable: none

## Summary

"Authenticate users using username and password."

## Description (as written)

> As a registered SecureBank user,
> I want to log in using my username and password,
> So that I can securely access my banking account.
>
> **Acceptance Criteria**
>
> **1 - Login page display**
>
> **2 - Successful login**
>
> **3 - Invalid credentials**
>
> **4 - Mandatory field validation**
>
> **5 - Password visibility**
>
> **6 - Forgot Password navigation**
>
> * (empty bullet)

Note: the ticket uses an en dash in each criterion heading ("1 – Login page display"); it is shown here as a hyphen. The description ends with one empty bullet item.

## Acceptance criteria

The ticket lists six acceptance criteria as headings only. None of them has a body: no Given/When/Then, no expected result, no message text, no values.

| AC | Heading (exact) | Detail in ticket |
|---|---|---|
| AC1 | 1 – Login page display | none |
| AC2 | 2 – Successful login | none |
| AC3 | 3 – Invalid credentials | none |
| AC4 | 4 – Mandatory field validation | none |
| AC5 | 5 – Password visibility | none |
| AC6 | 6 – Forgot Password navigation | none |

Because the criteria carry no expected results, every expected result used in scenarios must come from the app mapping (observed behavior) and be confirmed by the product owner. Observed behavior is not the requirement; a mismatch found later is a defect candidate or a product-owner question, not a corrected expectation.

## Business rules and values

None stated. The ticket names no field lengths, lockout rules, attempt limits, session duration, redirect target after sign-in, or password rules.

## Roles and permitted actions

- "registered SecureBank user": can log in with username and password to access their banking account.
- No other roles are named (no admin, locked, or unregistered user rules).

## Messages named in the ticket

None. No error, validation or success message text is given.

## Comments (author, date, text)

None. The ticket has 0 comments.

## Linked Confluence content

None. No Confluence links appear in the description or comments.

## Linked issues and attachments

- Linked issues: none.
- Attachments: none.

## Open questions and conflicts

1. Status conflict: the ticket status is `To Do`, but the request states development is done. Confirm the status is just not updated, and that the live app at https://qaplayground.com/bank/ is the build under test.
2. AC1 Login page display: which elements must be shown (title, logo, username field, password field, sign-in button, Forgot Password link, show/hide toggle, any demo credentials hint)? Any required labels or placeholders?
3. AC2 Successful login: where must the user land (dashboard?), and what confirms success (welcome text, user name)? Must the session persist across reload?
4. AC3 Invalid credentials: exact error text? Same message for wrong username and wrong password (to avoid user enumeration)? Are fields cleared? Is there an attempt limit or lockout?
5. AC4 Mandatory field validation: exact messages for empty username, empty password, and both empty? Is whitespace-only input treated as empty? Is validation inline, on submit, or via disabled button?
6. AC5 Password visibility: is the password masked by default? Is there a show/hide toggle, and what are its labels/icons? Does the toggle state reset after submit?
7. AC6 Forgot Password navigation: where must the link go (route, page title)? Is a full reset flow in scope for this ticket, or only the navigation?
8. Empty bullet at the end of the description: was content intended there?
