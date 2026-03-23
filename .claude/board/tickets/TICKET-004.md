---
id: TICKET-004
title: Architecture ADRs
status: backlog
blocked: false
assigned_to: arch-leo
created_by: pm-ada
priority: high
depends_on:
  - TICKET-003
filesystem_scope:
  - architecture/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Document the three key architectural decisions made during the dashboard design phase.
These ADRs capture decisions already resolved — this is documentation, not design.

## Acceptance criteria
- [ ] ADR-001: SQLite as read projection of markdown source of truth — covers sync architecture, markdown as canonical store, soft-delete strategy
- [ ] ADR-002: Polling with 5s interval, architected for SSE upgrade — covers why polling first, what SSE upgrade path looks like
- [ ] ADR-003: Monorepo layout with flattened backend imports, separate entrypoints — covers API vs sync separation, import convention
- [ ] All three follow the established ADR format: date, status (accepted), context, decision, reasoning, consequences, constraints for implementors

## Notes
- These decisions were made during a design grilling session on 2026-03-22
- Key constraint: markdown is source of truth, agents never touch SQLite directly
- Key constraint: denormalized schema — precompute inbox_count, last_run on agent rows
