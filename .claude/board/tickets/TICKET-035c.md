# TICKET-035c — QA Validation: Remove SQLite + Read Markdown

| Field | Value |
|---|---|
| **ID** | TICKET-035c |
| **Title** | QA Validation: Remove SQLite + Read Markdown |
| **Assigned To** | qa-vera |
| **Priority** | high |
| **Status** | backlog |
| **Blocked** | 0 |
| **Depends On** | TICKET-035b |
| **Created** | 2026-03-22 |

## Description

QA validation for TICKET-035. Verify the full removal of SQLite and sync watcher, and that
all API endpoints return real data from markdown files with correct response shapes.

## Acceptance Criteria

- [ ] All TICKET-035 acceptance criteria verified manually
- [ ] No SQLite file, no watchdog process, no seed data anywhere in codebase
- [ ] `make dev` starts exactly 2 processes (uvicorn + vite)
- [ ] All route URLs and response shapes unchanged from before
- [ ] Agent status derivation returns correct values
- [ ] All integration tests from TICKET-035b pass
- [ ] PASS/FAIL verdict issued

## Ticket Sequence

TICKET-035 (be-silas) -> TICKET-035b (test-kai) -> TICKET-035c (qa-vera)
