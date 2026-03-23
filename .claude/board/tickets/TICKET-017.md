---
id: TICKET-017
title: Integration Tests
status: in_progress
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-011
  - TICKET-012
  - TICKET-013
  - TICKET-014
  - TICKET-015
  - TICKET-016
filesystem_scope:
  - tests/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Write integration and E2E tests that validate the full pipeline:
markdown file → sync watcher → SQLite → FastAPI → frontend.

## Acceptance criteria
### Sync integration tests
- [ ] Write a markdown ticket file to watched directory → verify row appears in SQLite within debounce window (500ms + margin)
- [ ] Delete a markdown file → verify soft-delete (deleted_at set) in SQLite
- [ ] Write a file with malformed YAML frontmatter → verify parse_errors table is populated
- [ ] Modify an existing file → verify SQLite row is updated (not duplicated)
- [ ] Write agent status file → verify agent row status updated in SQLite

### API integration tests
- [ ] Seed DB → GET /api/agents → verify response contains all 11 agents with correct shape
- [ ] Seed DB → GET /api/tickets?status=in_progress → verify filtered results
- [ ] Seed DB → GET /api/tickets/{id} → verify includes messages and related ADRs
- [ ] Seed DB → GET /api/overview → verify all summary counts are correct
- [ ] POST /api/process/{id}/review → verify proposal markdown file has reviewed_at added

### E2E tests
- [ ] Startup seed: boot sync watcher against existing .claude/board/ → verify dashboard shows all data
- [ ] Live update: write new ticket file → verify it appears on Kanban within polling interval

## Notes
- Use pytest for backend integration tests
- E2E tests may need a test harness that starts sync + API + writes files
- Create a tests/fixtures/ directory with sample markdown files (valid and malformed)
