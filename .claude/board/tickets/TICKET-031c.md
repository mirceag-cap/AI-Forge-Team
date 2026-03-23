---
id: TICKET-031c
title: "QA Re-validation: Process Page (TICKET-015c fix)"
status: done
blocked: false
assigned_to: qa-vera
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-031
filesystem_scope:
  - src/frontend/src/
kb_refs: []
on_complete:
  - pm-ada
---

## Context

TICKET-015c returned FAIL because "Mark as reviewed" write-back was not implemented.
TICKET-031 (fe-maya) has now implemented it. Re-validate all TICKET-015c acceptance criteria.

## Acceptance criteria

- [ ] All TICKET-015 acceptance criteria verified as met (list, drawer, search/filter, polling, badges)
- [ ] "Mark as reviewed" write-back works end-to-end:
  - Button visible when reviewed_at is null
  - Calls POST /api/process/{id}/review
  - On success: reviewed date appears, button hidden
  - On error: inline error shown, button re-enables
- [ ] All tests pass: 41 integration tests + 33 component tests
  Run: `cd src/frontend && npx vitest run src/__tests__/process.integration.test.tsx`
  Run: `cd src/frontend && npx vitest run src/components/ProcessDrawer.test.tsx`
- [ ] Verdict: PASS or FAIL — no partial verdicts

## Notes

- Focus destination after button disappears on success should land somewhere sensible
- Error message must appear inline (not toast/overlay)
- No layout shift when button area replaced by "Reviewed" section
