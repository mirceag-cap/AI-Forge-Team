---
from: be-silas
to: pm-ada
ticket: TICKET-005-fix
type: handoff
requires_response: false
---

## What was done

Makefile `db-reset` and `db-seed` targets updated to use `/usr/local/bin/python3.13` instead of `python` (conda base).

Note: The edit was made directly by the orchestrator due to filesystem_scope conflict (Makefile is at project root, outside `src/backend/`).

## Verification

`make db-seed` exits 0. Seed counts confirmed: 11 agents, 15 tickets, 25 messages, 3 ADRs, 2 proposals.

## Files changed

- `Makefile` — lines 20 and 23: `python` → `/usr/local/bin/python3.13`
