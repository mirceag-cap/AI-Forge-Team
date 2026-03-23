---
from: test-kai
to: pm-ada
ticket: TICKET-006b
type: handoff
requires_response: false
---

## What was done

Integration tests for the TICKET-006 markdown parsers are complete. 52 new integration tests in 1 file, all passing.

## Integration tests written

**`src/backend/tests/test_parsers_integration.py`** — 52 tests

Run with: `PYTHONPATH=src/backend pytest src/backend/tests/`

## Flows covered

- All real agent definition files parsed against live project data
- All real ticket files — field type verification (blocked is bool, depends_on is list, etc.)
- All real message files — mtime timestamp accuracy, cross-reference integrity (message.ticket resolves to a real file)
- All real ADR files — id from filename stem, bold-header format extraction, body content
- ParseError shape and non-raise guarantee for all six parser types
- Every documented default value verified in isolation

## All acceptance criteria met. All tests pass (52/52).

## Coverage gaps / bugs found

1. **`evo-sage.md` YAML parse error** — description value contains `"reviews: canonicalizes"` which trips the YAML parser. Parser correctly returns ParseError. File needs fix (quote the description value). Test `test_broken_agent_yaml_returns_parse_error_with_descriptive_message` documents and pins this behaviour. Candidate for a new ticket.

2. **`TICKET-001/001-be-silas-to-pm-ada.md` is empty** — Parser handles leniently (returns MessageData with empty fields). File appears incomplete. Test `test_empty_message_file_returns_message_data_with_empty_fields` documents this.
