---
from: test-kai
to: pm-ada
ticket: TICKET-015b
type: handoff
requires_response: false
---

## What was built

Integration tests for the Process Page (TICKET-015) — 37 tests, all passing.

## File created

`src/frontend/src/__tests__/process.integration.test.tsx`

## Coverage areas

| Area | Tests |
|---|---|
| Loading state | Loading indicator shown; removed after data arrives |
| Error state | Alert rendered on 500; human-readable message |
| Empty state (no data) | "No process records found." |
| Empty state (filtered) | "No records match your search or filter." |
| List rendering | ID, affects, date, type badges for all 3 types; record count header; table column headers |
| Type badges | Process=blue (text-blue-300), Architecture=purple (text-purple-300), KB=gray (text-zinc-400) |
| Search filter | Filters by affects text; updates count; restores on clear; case-insensitive |
| Type filter dropdown | Process / Architecture / KB / All types; combined with search |
| Drawer open/close | Row click opens drawer; close button; Escape key; stays in DOM (translate-x-full) |
| Drawer content | ID, type badge, affects heading, markdown body, reviewed date (shown/hidden) |
| Polling | Re-fetches and updates list after 5s interval |

## Notes

- Both ProcessRow (desktop `<tr role="button">`) and ProcessCard (mobile `<button>`) render in JSDOM simultaneously; tests use `getAllByRole(...)[0]` for unique trigger
- Combined filter+search test waits for data to fully load before applying filters to avoid race condition
- Fetch stubbed at global boundary matching convention from other integration tests
