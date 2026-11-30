---
name: qa-explore
description: Walk through a web application with the Playwright MCP browser and capture everything needed to design and automate test scenarios - pages, routes, forms, fields, validations, exact messages, states, test data, flows, data-testid attributes, network requests, console errors and client storage - then write a structured exploration report under doc/. Use when asked to explore, map, or survey an app before writing test cases.
---

# qa-explore

Explore a web application as a QA engineer would. Produce a report that a scenario writer and an automation engineer can use without re-visiting the app.

## Inputs

- Start URL, held in `START_URL`:
  1. If the user provides a URL, use it.
  2. Otherwise use `https://qaplayground.com/bank/login`.

  Record it in the report's "Start URL" field.
- Credentials: only those the app publishes or the user supplies in chat. Never invent credentials.

## Browser: Playwright MCP

Use the Playwright MCP server. It runs the same browser engine as the test suite, in an isolated in-memory profile, at the suite's viewport (1680x906, set in `.mcp.json`). Load the tools in one ToolSearch call:

`select:mcp__playwright__browser_navigate,mcp__playwright__browser_navigate_back,mcp__playwright__browser_snapshot,mcp__playwright__browser_click,mcp__playwright__browser_type,mcp__playwright__browser_fill_form,mcp__playwright__browser_select_option,mcp__playwright__browser_press_key,mcp__playwright__browser_hover,mcp__playwright__browser_wait_for,mcp__playwright__browser_network_requests,mcp__playwright__browser_console_messages,mcp__playwright__browser_evaluate,mcp__playwright__browser_handle_dialog,mcp__playwright__browser_emulate_media,mcp__playwright__browser_resize,mcp__playwright__browser_take_screenshot,mcp__playwright__browser_tabs,mcp__playwright__browser_close`

Use Claude in Chrome only if the user asks for it, or Playwright MCP is not available. Record the tool used in the report.

| Need | Tool |
|---|---|
| Page structure, roles, names, refs, visible text | `browser_snapshot` (the accessibility tree). Read it instead of guessing. |
| Act on an element | `browser_click`, `browser_type`, `browser_fill_form`, `browser_select_option`, `browser_press_key`, using refs from the latest snapshot |
| Wait for a result | `browser_wait_for` with text. Never a fixed time. |
| Requests per action | `browser_network_requests` |
| JavaScript errors and warnings | `browser_console_messages` |
| Test IDs, storage, counts | `browser_evaluate` |
| A dialog | `browser_handle_dialog`: record the message, then dismiss it |
| Dark mode, reduced motion | `browser_emulate_media` |
| Narrow layouts | `browser_resize`, then restore 1680x906 |
| Layout questions only | `browser_take_screenshot` |

Useful `browser_evaluate` functions:

- Test IDs on the page: `() => [...document.querySelectorAll('[data-testid]')].map(e => ({ id: e.getAttribute('data-testid'), tag: e.tagName.toLowerCase(), text: (e.innerText || e.value || '').trim().slice(0, 60) }))`
- Storage keys: `() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) })`
- Shape of a stored value, keys only: `() => { const v = JSON.parse(localStorage.getItem('<key>') || '{}'); return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.isArray(x) ? 'array(' + x.length + ')' : typeof x])); }`

## Procedure

1. **Open the start URL.** Take a snapshot.
2. **Record the entry page:** title, URL, every field (label, placeholder, type, required), buttons, links, checkboxes, visible copy, and the page's test IDs.
3. **Probe validation** on each form:
   - Submit empty.
   - Submit with invalid or wrong values.
   - Submit with valid values.
   - Record each exact error message and where it appears.
   - Note stale-state effects, such as an error that stays after the input is fixed.
4. **Authenticate** with each documented role. Record the post-login URL and landing page. Clear storage between roles with `browser_evaluate`.
5. **Crawl every navigation item** in the signed-in shell. For each page record:
   - Route and page title.
   - Headings and primary actions.
   - Forms: fields, types, options, defaults, required markers, submit and cancel controls.
   - Tables: columns, row count, pagination, filters, sorting, empty states.
   - Lists and badges: counts, statuses, units.
   - Test IDs: the list from `browser_evaluate`. Note controls that have none.
6. **Capture network traffic.** After each main action (sign-in, submit, filter, paginate), call `browser_network_requests`. Record method, path and status for requests to the app's own origin. Ignore static assets and third-party requests. If an action makes no request, record "client-side only". This decides which checks can run at the API layer.
7. **Capture client storage.** Record the storage keys and the shape of each app value (keys and types, not values). Note which actions change which keys.
8. **Capture console output.** Call `browser_console_messages` on each page. Record errors and warnings.
9. **Capture data.** Record the values shown (balances, dates, statuses) and whether they agree across pages, such as totals that should match their parts.
10. **Check UI-only features** and label them as such when the page says so. Check dark mode with `browser_emulate_media`.
11. **Check guarded routes.** Clear storage, then visit each protected URL signed out. Record where it goes.
12. **Close the browser** with `browser_close`.
13. **Write the report** using the template below.

## Report template

Save as `doc/<app-slug>-exploration.md`:

```markdown
# <App name> - Exploration Report

- Start URL:
- Explored on: <date>
- Roles tested:
- Tooling: <Playwright MCP version, viewport> or <other tool and why>

## 1. Site map
| Route | Page | Access | Notes |

## 2. Pages and elements
### <Page>
- Purpose:
- Fields: name | type | required | default | options/constraints
- Actions: label | effect | destination
- Validation: trigger | exact message | location
- States: empty / loaded / error / loading
- Test IDs: id | element | text

## 3. Flows
Step-by-step paths a user takes, including success and failure branches.

## 4. Test data
| Role/value | Purpose | Observed behavior |

## 5. Network
| Action | Method | Path | Status | Notes |
State plainly which operations are client-side only.

## 6. Client storage
| Key | Shape (keys and types) | Changed by |

## 7. Console
| Page | Level | Message |

## 8. Observations and anomalies
Inconsistencies, stale states, unverified items, and UI-only features.

## 9. Scenario candidates
Brief list of behaviors worth a test, grouped by page or flow. Do not write full test cases here.
```

## Rules

- Record only what was observed. Mark anything unverified as unverified.
- Quote error messages exactly.
- Do not trigger dialogs on purpose. If one opens, record its message and dismiss it.
- Keep secrets out of the report: no tokens, session values, passwords, or full account numbers.
- Do not submit real-world financial actions beyond the test app's own flows, and do not use credentials that were not published by the app or supplied by the user.
- Do not write test cases or code in this skill. That belongs to the scenario and automation stages.
