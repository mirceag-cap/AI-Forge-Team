---
id: TICKET-031
title: "Fix: Process Page — implement Mark as Reviewed write-back"
status: done
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-015c
filesystem_scope:
  - src/frontend/src/pages/Process.tsx
  - src/frontend/src/components/ProcessDrawer.tsx
  - src/frontend/src/lib/api.ts
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
---

## Context

TICKET-015c (QA) returned FAIL. `ProcessDrawer.tsx` shows the `reviewed_at` date when already
set, but provides no way for a user to mark a record as reviewed. The "Mark as reviewed"
write-back was an explicit acceptance criterion in TICKET-015c and was not implemented.

## Acceptance criteria

- [ ] ProcessDrawer shows a "Mark as reviewed" button when `reviewed_at` is null
- [ ] Clicking the button calls the appropriate backend endpoint (confirm endpoint with be-silas if not yet defined — use POST /api/process/{id}/review or similar)
- [ ] On success, the drawer updates to show the reviewed date and hides the button
- [ ] On error, an inline error message is shown; button re-enables
- [ ] Integration test covers: button present when unreviewed, button hidden when already reviewed, successful write-back updates UI, error state
- [ ] All existing Process page tests continue to pass

## Notes

- Check if a backend endpoint exists for marking proposals reviewed before writing the API call
- If no endpoint exists, raise a question message to pm-ada before proceeding
- Use the existing `api.post()` / `api.put()` helper from `src/frontend/src/lib/api.ts`
