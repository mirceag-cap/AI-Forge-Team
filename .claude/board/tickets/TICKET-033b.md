# TICKET-033b — Integration Tests: Agent Status Derivation

| Field | Value |
|---|---|
| **ID** | TICKET-033b |
| **Title** | Integration Tests: Agent Status Derivation |
| **Assigned To** | test-kai |
| **Priority** | high |
| **Status** | cancelled |
| **Blocked** | 0 |
| **Depends On** | TICKET-033 |
| **Created** | 2026-03-22 |

## Description

Write integration tests for the agent status derivation logic introduced in TICKET-033.

### Test coverage required

- Agent with an `in_progress` ticket returns status `"running"`
- Agent with a `review` ticket returns status `"review"`
- Agent with a `blocked` ticket returns status `"blocked"`
- Agent with no active tickets returns status `"idle"`
- No response ever contains the value `"working"`
- Multiple agents with different statuses in one response

## Acceptance Criteria

- [ ] All four status derivation cases tested
- [ ] Edge cases covered (no tickets, multiple tickets)
- [ ] All tests pass

## Ticket Sequence

TICKET-033 (be-silas) -> TICKET-033b (test-kai) -> TICKET-033c (qa-vera)
