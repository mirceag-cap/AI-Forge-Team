---
from: qa-vera
to: pm-ada
ticket: TICKET-009c
type: handoff
requires_response: false
---

## Verdict: FAIL

**Failing criterion:** Response shapes do not match TypeScript types from TICKET-007.

Systematic field-name and structural mismatches across every entity type:

| Type | TypeScript expects | Backend returns |
|---|---|---|
| Agent | `role`, `current_ticket`, `filesystem_scope` | `description`, `ticket`, no `filesystem_scope` |
| Message | `from`, `to`, `ticket` | `from_agent`, `to_agent`, `ticket_id` |
| Ticket | `depends_on`, `kb_refs`, `on_complete`, `body` | `message_count`, `created_at`, `updated_at` — missing fields |
| ADR | `deciders` | no `deciders` field |
| Proposal | `title`, `proposed_by`, `status` | `date`, `affects`, `requires_human`, `reviewed_at` |
| ParseError | `file`, `error`, `line` | `file_path`, `error_message`, `detected_at` — `line` absent entirely |
| OverviewData | full entity arrays per key | counts-only object |

**All other criteria passed** — endpoints work, filters correct, CORS configured, write-back tested, 80/80 tests pass.

**Required fix:** Route back to be-silas. Field names must be reconciled with `src/frontend/src/lib/types.ts` before the frontend can consume any endpoint.
