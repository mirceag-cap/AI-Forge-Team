# TICKET-032 — Design Audit + Per-Page Specs

| Field | Value |
|---|---|
| **ID** | TICKET-032 |
| **Title** | Design Audit + Per-Page Specs |
| **Assigned To** | des-iris |
| **Priority** | high |
| **Status** | in_progress |
| **Blocked** | 0 |
| **Depends On** | — |
| **Created** | 2026-03-22 |

## Description

Audit all 6 content pages against the existing system spec at `docs/design/system.md`.
Identify gaps and inconsistencies. Write one spec file per page in `docs/design/`:

- `docs/design/TICKET-032-overview-spec.md`
- `docs/design/TICKET-032-agents-spec.md`
- `docs/design/TICKET-032-board-spec.md`
- `docs/design/TICKET-032-messages-spec.md`
- `docs/design/TICKET-032-adrs-spec.md`
- `docs/design/TICKET-032-process-spec.md`

Each spec must include:
1. Layout structure
2. Component inventory
3. Gap analysis vs system.md
4. Reference component definitions

fe-maya reads these specs before any future UI ticket.

## Acceptance Criteria

- [ ] All 6 spec files exist in `docs/design/`
- [ ] Each spec contains: layout structure, component inventory, gap analysis, reference components
- [ ] Specs are internally consistent with `docs/design/system.md`
- [ ] No code written — design specs only

## Ticket Sequence

Single design-only ticket. After TICKET-032 completes, six per-page implementation tickets will be proposed (full UI sequence each: des-iris spec exists -> fe-maya -> test-kai -> qa-vera).
