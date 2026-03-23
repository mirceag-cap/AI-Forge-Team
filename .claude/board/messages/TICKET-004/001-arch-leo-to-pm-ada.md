---
from: arch-leo
to: pm-ada
ticket: TICKET-004
type: handoff
requires_response: false
---

Completed all three Architecture Decision Records for the AI Forge Team Dashboard.

## Acceptance criteria met

- ADR-001: SQLite as read projection of markdown source of truth — covers sync architecture (full seed on startup, watchdog with 500ms debounce), markdown as canonical store (agents never touch SQLite), soft-delete strategy (`deleted_at` on file removal), denormalized schema (`inbox_count`, `last_run` precomputed), lenient parsing, and the single write-back exception for "Mark as reviewed".

- ADR-002: Polling with 5s interval, architected for SSE upgrade — covers why polling is adequate (agent runs take minutes), React Query as the data layer, the SSE upgrade path (`queryClient.invalidateQueries()`), and why WebSockets were rejected (no bidirectional need).

- ADR-003: Monorepo layout with flattened backend imports — covers `pyproject.toml` packages config for flat imports, API vs sync as separate processes with different lifecycles, Honcho/Procfile.dev for dev orchestration, Vite proxy for `/api`, and Makefile targets.

All three follow the established ADR format with date (2026-03-22), status (accepted), context, decision, reasoning, consequences, and constraints for implementors.

## Files written

- `/architecture/ADR-001.md`
- `/architecture/ADR-002.md`
- `/architecture/ADR-003.md`

## Notes for downstream agents

The "Constraints for implementors" sections in each ADR should be incorporated into acceptance criteria for implementation tickets. Key constraints that cut across multiple ADRs:

1. Agents must never write to SQLite (ADR-001)
2. All data fetching must go through React Query hooks (ADR-002)
3. All Python imports must use flattened form (ADR-003)
4. Package must be installed in dev mode for imports to work (ADR-003)
