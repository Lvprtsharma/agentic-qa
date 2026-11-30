---
name: qa-jira-ticket
description: Read a Jira ticket (summary, description, comments, and linked Confluence pages) through the Atlassian MCP and write a requirements context report under doc/. Use before qa-scenarios when the test basis is a Jira story, bug or task, or when asked to pull ticket details for test design.
---

# qa-jira-ticket

Gather everything a tester needs from a Jira ticket and save it as a context report that `qa-scenarios` can use as its input.

## Inputs

- Jira issue key, for example `SB-123`. Required. If it is missing, ask for it.
- Optional: Confluence links. Found automatically in the description and comments.

## Output

`doc/jira-<KEY>-context.md`, where `<KEY>` is the issue key in lowercase, for example `doc/jira-sb-123-context.md`.

## Procedure

1. **Resolve the site.** Call `mcp__jira__getAccessibleAtlassianResources` to get the `cloudId`. Reuse it for every later call in this run.
2. **Fetch the issue.** Call `mcp__jira__getJiraIssue` with `fields` set to `["summary","description","status","issuetype","priority","labels","components","assignee","reporter","created","updated","comment","issuelinks","attachment"]` and `responseContentFormat` set to `markdown`.
   - Read every comment, not just the last one. Note the author and date for each.
   - Record linked issues (`issuelinks`) and attachment names. Do not download attachments.
3. **Follow Confluence links.** Scan the description and comments for URLs that contain `atlassian.net/wiki` or `/wiki/`. For each one:
   - Get the page ID from the `/pages/<id>/` segment, or use the tiny-link ID from `/wiki/x/<id>`.
   - Call `mcp__jira__getConfluencePage` with `contentFormat` set to `markdown`.
   - Record the title and the body. If the page cannot be read, record the link and the reason. Do not guess its contents.
   - Only follow links to pages on the same site. Do not follow other external links.
4. **Extract testable items.** From the combined text, list:
   - Acceptance criteria, exactly as written.
   - Business rules, with the values they name (limits, fees, statuses, date rules).
   - User roles and the actions each role can take.
   - Error and validation messages named in the ticket.
   - Open questions, ambiguities, and anything the comments changed or contradicted.
5. **Write the report.** Use the structure below. Quote the ticket and Confluence text exactly where it defines behavior.
6. **Report back.** Give the file path, the issue status, the number of comments read, and the Confluence pages followed or skipped.

## Document structure

```markdown
# Jira <KEY> - Ticket context

- Source: <issue URL>
- Type / status / priority / labels / components
- Fetched: <date and time>
- Confluence pages followed: <title (URL)>, or "none"
- Confluence pages not readable: <link and reason>, or "none"

## Summary
## Description (as written)
## Acceptance criteria
## Business rules and values
## Roles and permitted actions
## Messages named in the ticket
## Comments (author, date, text)
## Linked Confluence content (per page: title, key points, quoted rules)
## Linked issues and attachments
## Open questions and conflicts
```

## Rules

- Read-only. Do not edit or transition the ticket, and do not post comments. Posting is a separate step, done by `qa-scenarios` after the user approves the scenarios.
- Quote text exactly. Do not invent acceptance criteria. If the ticket has none, say so under "Acceptance criteria".
- Keep secrets out of the report. If a comment or page contains a password, token or account number, record that it contains one and do not copy the value.
- If the ticket key does not exist or the user has no access, stop and report the error from the tool. Do not write a partial report.
