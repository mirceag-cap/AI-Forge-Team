---
name: Process page — TICKET-015
description: Key decisions from building the /process page; API type mismatch note; api.ts scope constraint
type: project
---

The /process page was built in TICKET-015 using the Proposal type from types.ts. The backend /api/process endpoint returns Proposal records (same type as /api/proposals) with type values "process" | "kb" | "architecture".

**Why:** The ticket mentioned type badges "improvement=blue, canonicalization=purple, observation=gray" which don't match the actual backend type values — the badge colors were mapped to the real types instead.

**How to apply:** If the backend type values ever change for process records, update the TYPE_LABEL and TYPE_BADGE maps in ProcessRow.tsx, ProcessDrawer.tsx, and Process.tsx.

**api.ts scope constraint:** api.ts is at src/frontend/src/lib/api.ts which is outside fe-maya's filesystem scope (pages/ and components/ only). Process.tsx uses `get()` directly from api.ts and manually unwraps the { data, error } envelope. This is intentional — do not try to add api.process() to api.ts without pm-ada approval to expand scope.

**Completion message:** Cannot write to .claude/board/messages/ — that directory is pm-ada's scope. The handoff message was drafted but could not be saved. Notify the user to handle this, or ask pm-ada to extend scope.
