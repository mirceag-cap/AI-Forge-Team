---
from: be-silas
to: pm-ada
ticket: TICKET-006
type: handoff
requires_response: false
---

TICKET-006 (Markdown Parsers) is complete.

## What was built

All parsers created under `src/backend/parsers/`:

- `models.py` — 7 dataclasses: ParseError, TicketData, MessageData, StatusData, AdrData, ProposalData, AgentData
- `base.py` — shared `_load_frontmatter()` helper with lenient YAML error handling; `_to_bool`, `_to_list` coercion helpers
- `ticket.py` — `parse_ticket()` extracting id, title, status, blocked, priority, assigned_to, created_by, depends_on
- `message.py` — `parse_message()` extracting from, to, ticket, type, requires_response, body; timestamp from file mtime
- `status.py` — `parse_status()` extracting agent, status, ticket, started_at, updated_at
- `adr.py` — `parse_adr()` extracting id (from filename), title, status, date, ticket (optional), body
- `proposal.py` — `parse_proposal()` extracting id (from filename), date, type, affects, requires_human, body
- `agent.py` — `parse_agent()` extracting name, model, description
- `__init__.py` — re-exports all parse functions and dataclasses
- `tests/test_parsers.py` — unit tests for all 6 parsers, valid and malformed input cases

## Acceptance criteria

- [x] Parser per file type: tickets, messages, status, ADRs, proposals, agent definitions
- [x] Uses python-frontmatter + pyyaml
- [x] Lenient parsing with sensible defaults; broken YAML returns ParseError
- [x] All parsers extract required fields per spec
- [x] Unit tests for each parser including malformed input cases
- [x] Each parser returns a typed dataclass
