---
from: fe-maya
to: pm-ada
ticket: TICKET-009-fix
type: handoff
requires_response: false
---

## What was done

TypeScript types updated to match backend response shapes exactly. 142 tests pass, TypeScript compiles clean.

## Files modified

- `src/frontend/src/lib/types.ts` — complete rewrite to match backend shapes
- `src/frontend/src/lib/api.ts` — `messages()` return type updated to `MessageGroup[]`
- `src/frontend/src/components/ParseErrorBanner.tsx` — `err.file` → `err.file_path`, `err.error` → `err.error_message`, `err.line` → `err.detected_at`
- `src/frontend/src/__tests__/types-and-config.integration.test.ts` — all type fixtures updated
- `src/frontend/src/__tests__/parse-error-banner.integration.test.tsx` — `SAMPLE_ERRORS` fixtures updated, `line` test replaced with `detected_at`

## Mismatches fixed

| Type | Change |
|---|---|
| `Agent` | Removed `role`, `current_ticket`, `filesystem_scope`. Added `description`, `ticket`, `last_run`, `inbox_count`, `started_at`, `updated_at` |
| `Message` | `from` → `from_agent`, `to` → `to_agent`, `ticket` → `ticket_id` |
| `MessageGroup` | New interface for grouped inbox response |
| `Ticket` | Removed `depends_on`, `kb_refs`, `on_complete`, `body`. Added `message_count`, `created_at`, `updated_at` |
| `ADR` | Removed `deciders`. Added `ticket: string \| null` |
| `Proposal` | Removed `title`, `proposed_by`, `status`, `created_at`. Added `date`, `affects`, `requires_human`, `reviewed_at` |
| `ParseError` | Removed `file`, `error`, `line`. Added `id`, `file_path`, `error_message`, `detected_at` |
| `OverviewData` | Replaced full entity arrays with counts-only structure matching backend |

## All tests pass (142/142). TypeScript compiles clean.
