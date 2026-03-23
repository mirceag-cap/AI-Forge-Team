# TICKET-034 — Change Polling Interval: 5s to 60s

| Field | Value |
|---|---|
| **ID** | TICKET-034 |
| **Title** | Change Polling Interval: 5s to 60s |
| **Assigned To** | fe-maya |
| **Priority** | medium |
| **Status** | backlog |
| **Blocked** | 0 |
| **Depends On** | TICKET-017 (soft -- E2E live-update test must exist before changing interval) |
| **Created** | 2026-03-22 |

## Description

Change all `interval: 5000` calls and the `usePolling.ts` default to `60000`. Also update the Board.tsx ADRs interval (currently 30000) to 60000 for uniformity.

### Files to change

- `src/frontend/src/hooks/usePolling.ts` line 35 (default param)
- `src/frontend/src/pages/Overview.tsx` line 18
- `src/frontend/src/pages/Agents.tsx` line 20
- `src/frontend/src/pages/Messages.tsx` lines 36, 380
- `src/frontend/src/pages/Board.tsx` lines 188, 195, 209, 217
- `src/frontend/src/pages/ADRs.tsx` line 112
- `src/frontend/src/pages/Process.tsx` line 142

## Acceptance Criteria

- [ ] Browser network tab shows ~60s between API calls
- [ ] Grep confirms zero `5000` polling values remain in frontend
- [ ] All existing tests still pass (update any interval-dependent assertions)

## Note for TICKET-034b (test-kai)

Update the E2E assertion that validates "file write -> Kanban update within polling interval" -- it must now expect up to 60s, not 5s.

## Ticket Sequence

TICKET-034 (fe-maya) -> TICKET-034b (test-kai) -> TICKET-034c (qa-vera)
