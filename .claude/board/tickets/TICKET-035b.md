# TICKET-035b — Integration Tests: Remove SQLite + Read Markdown

| Field | Value |
|---|---|
| **ID** | TICKET-035b |
| **Title** | Integration Tests: Remove SQLite + Read Markdown |
| **Assigned To** | test-kai |
| **Priority** | high |
| **Status** | backlog |
| **Blocked** | 0 |
| **Depends On** | TICKET-035 |
| **Created** | 2026-03-22 |

## Description

Write integration tests for the changes in TICKET-035. All API routes now read markdown files
directly instead of querying SQLite. Tests must verify:

- Each endpoint returns correctly parsed data from real markdown files
- Agent status derivation logic works (blocked > in_progress > review > idle)
- No SQLite imports or database references remain in the codebase
- Response shapes match existing Pydantic models exactly

## Acceptance Criteria

- [ ] Integration tests cover all 6 API endpoints (agents, tickets, messages, adrs, process, overview)
- [ ] Agent status derivation tested for all 4 cases + priority ordering
- [ ] Tests verify no SQLite/watchdog artifacts remain
- [ ] All tests pass

## Ticket Sequence

TICKET-035 (be-silas) -> TICKET-035b (test-kai) -> TICKET-035c (qa-vera)
