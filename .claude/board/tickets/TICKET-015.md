---
id: TICKET-015
title: Process Page
status: review
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-009
  - TICKET-010
filesystem_scope:
  - src/frontend/src/pages/
  - src/frontend/src/components/
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Build the /process page showing evo-sage process evolution records.

## Acceptance criteria

- [ ] List of process records: ID, title, date, type badge (improvement=blue, canonicalization=purple, observation=gray)
- [ ] Click opens drawer with full markdown content rendered
- [ ] Search/filter by type
- [ ] Polls /api/process at 5s interval
- [ ] Component tests for ProcessRow and ProcessDrawer

## Notes

- Use react-markdown (already installed) for markdown rendering
- Same patterns as ADR Log page (TICKET-014)
