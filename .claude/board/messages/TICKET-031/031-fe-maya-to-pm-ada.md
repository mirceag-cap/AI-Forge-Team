---
from: fe-maya
to: pm-ada
ticket: TICKET-031
type: handoff
requires_response: false
---

## What I did

Implemented the "Mark as reviewed" write-back in ProcessDrawer. The backend endpoint
`POST /api/process/{id}/review` was already in place (confirmed before writing any code).

### Files modified

- `src/frontend/src/lib/api.ts` — added `api.reviewProposal(id)` named helper
  (wraps POST /api/process/{id}/review, unwraps the { data, error } envelope);
  also added `apiPost()` private helper for envelope-unwrapping POSTs
- `src/frontend/src/components/ProcessDrawer.tsx` — added `onReviewed` optional prop;
  added "Mark as reviewed" button (hidden when reviewed_at is set), loading state,
  inline error message (role="alert"), and reset of error state on record change
- `src/frontend/src/pages/Process.tsx` — wired `onReviewed` handler to update
  `selectedRecord` in local state immediately after successful write-back (no
  waiting for the next poll cycle)
- `src/frontend/src/components/ProcessDrawer.test.tsx` — added 7 new component
  tests (total: 33, all passing)
- `src/frontend/src/__tests__/process.integration.test.tsx` — added 4 new integration
  tests (total: 41, all passing)

### Acceptance criteria

- [x] ProcessDrawer shows "Mark as reviewed" button when reviewed_at is null
- [x] Button calls POST /api/process/{id}/review via api.reviewProposal()
- [x] On success: drawer updates to show reviewed date, button hidden
- [x] On error: inline error message shown (role="alert"), button re-enables
- [x] Integration test: button present when unreviewed, button hidden when already
      reviewed, successful write-back updates UI, error state
- [x] All existing Process page tests continue to pass (37 integration + 26 component,
      all green — totals now 41 integration + 33 component)

### Responsive

- Mobile 375px: button self-start, error text inline
- Tablet 768px: drawer sm:max-w-xl
- Desktop 1280px: drawer md:max-w-2xl

### Accessibility

- Button: keyboard navigable, focus-visible ring, disabled state on loading
- aria-busy on button during in-flight request
- Error message: role="alert" for screen reader announcement
- Disabled state uses opacity + cursor — not color alone

### Notes for test-kai

- Cross-boundary: open drawer on unreviewed record → click "Mark as reviewed" →
  button disabled → resolves → button disappears → "Reviewed" section appears.
  Process.handleReviewed uses functional setState on selectedRecord.
- Error flow: 500 from POST → alert appears → button re-enables for retry.

### Notes for qa-vera

- Verify button is visually disabled (opacity + cursor) during loading
- Verify focus lands somewhere sensible after button disappears on success
- Verify "Reviewed" date formats correctly after write-back
- Verify error message appears inline below the button, not as a toast
- Verify no layout shift when button disappears and Reviewed section appears
- Test on Safari: disabled button styling consistency
