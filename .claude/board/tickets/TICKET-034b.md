# TICKET-034b — Integration Tests: Polling Interval Change

| Field | Value |
|---|---|
| **ID** | TICKET-034b |
| **Title** | Integration Tests: Polling Interval Change |
| **Assigned To** | test-kai |
| **Priority** | medium |
| **Status** | backlog |
| **Blocked** | 0 |
| **Depends On** | TICKET-034 |
| **Created** | 2026-03-22 |

## Description

Verify polling interval changes from TICKET-034 and update any E2E tests that depend on the polling interval.

### Test coverage required

- Confirm `usePolling.ts` default is 60000
- Confirm no `5000` polling values remain in frontend source
- Update E2E live-update test to expect up to 60s window (was 5s)
- All existing tests still pass with the new interval

## Acceptance Criteria

- [ ] E2E test updated to allow 60s polling window
- [ ] No test references the old 5000ms interval
- [ ] All tests pass

## Ticket Sequence

TICKET-034 (fe-maya) -> TICKET-034b (test-kai) -> TICKET-034c (qa-vera)
