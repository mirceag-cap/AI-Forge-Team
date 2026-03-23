---
id: TICKET-006
title: Markdown Parsers
status: done
blocked: false
assigned_to: be-silas
created_by: pm-ada
priority: high
depends_on:
  - TICKET-005
filesystem_scope:
  - src/backend/parsers/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Build markdown frontmatter parsers for each file type the sync watcher will process.
Parsers must be lenient — agents are LLMs and may produce slightly malformed YAML.

## Acceptance criteria
- [ ] Parser per file type: tickets, messages, status, ADRs, proposals, agent definitions
- [ ] Uses python-frontmatter + pyyaml
- [ ] Lenient parsing: missing fields get sensible defaults, broken YAML returns a ParseError object (file_path, error_message)
- [ ] Ticket parser extracts: id, title, status, blocked, priority, assigned_to, created_by, depends_on
- [ ] Message parser extracts: from, to, ticket, type, requires_response, body, infers timestamp from file mtime
- [ ] Status parser extracts: agent, status, ticket, started_at, updated_at
- [ ] ADR parser extracts: id (from filename), title, status, date, ticket (for bidirectional linking), body (full markdown below frontmatter)
- [ ] Proposal parser extracts: id (from filename), date, type, affects, requires_human, body
- [ ] Agent parser extracts: name, model, description
- [ ] Unit tests for each parser including malformed input cases
- [ ] Each parser returns a typed dataclass or dict

## Notes
- Default values: priority→medium, status→backlog, blocked→false, requires_response→false
- ADR `ticket` field may not exist in all ADRs — return None if missing
- Agent definitions use YAML frontmatter identical to ticket format
