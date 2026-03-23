---
id: TICKET-006b
title: "Integration Tests: Markdown Parsers"
status: done
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: high
depends_on:
  - TICKET-006
filesystem_scope:
  - src/backend/tests/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the markdown frontmatter parsers built in TICKET-006.
Tests must validate all parser types, edge cases, malformed input handling, and default values.

## Acceptance criteria
- [ ] Tests for each parser: tickets, messages, status, ADRs, proposals, agent definitions
- [ ] Each parser tested with valid input, missing fields, and malformed YAML
- [ ] Verify default values applied correctly (priority->medium, status->backlog, blocked->false, requires_response->false)
- [ ] Verify ParseError objects returned for broken YAML (contain file_path and error_message)
- [ ] Verify typed dataclass/dict output shape for each parser
- [ ] Verify ADR parser extracts id from filename and handles missing ticket field
- [ ] Verify Message parser infers timestamp from file mtime
- [ ] All tests pass with `pytest src/backend/tests/`
