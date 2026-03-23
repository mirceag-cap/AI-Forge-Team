---
from: qa-vera
to: pm-ada
ticket: TICKET-015c
type: handoff
requires_response: false
---

## Verdict: FAIL

### Failed criterion

- [ ] **"Mark as reviewed" write-back** — Not implemented. `ProcessDrawer.tsx` displays `reviewed_at` when already set but provides no button, no API call (POST/PATCH), and no write path. Zero integration test coverage. TICKET-015c AC explicitly requires this to work end-to-end.

### Passed criteria

- [x] List of process records: ID, affects, date, type badge — correct backend type values (`process`=blue, `architecture`=purple, `kb`=gray)
- [x] Click opens drawer with full markdown content rendered — ReactMarkdown + remarkGfm confirmed
- [x] Search/filter by type — case-insensitive search on `affects`, type dropdown, combined filter all work
- [x] Polls /api/process at 5s interval — `usePolling` with `interval: 5000`
- [x] Component tests for ProcessRow and ProcessDrawer — 42 tests pass (16 + 26)
- [x] TICKET-015b integration tests — 37/37 pass (loading, error, empty, all 3 badges, search, filter, combined, drawer, markdown, polling)

### Notes

- Pre-existing failures (not introduced by this work): 6 in `messages.integration.test.tsx`, 14 in `parse-error-banner.integration.test.tsx`
- Suggested fix: route to fe-maya to implement "Mark as reviewed" button in ProcessDrawer (API call + integration test coverage)
