---
id: TICKET-019
title: Documentation
status: backlog
blocked: false
assigned_to: doc-hugo
created_by: pm-ada
priority: low
depends_on:
  - TICKET-018
filesystem_scope:
  - docs/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Write documentation for the dashboard after implementation is stable and security audit passes.

## Acceptance criteria
- [ ] `docs/README.md` — project overview, architecture diagram (text-based), tech stack, setup instructions
- [ ] `docs/api/README.md` — endpoint reference (can reference FastAPI's auto-generated OpenAPI docs at /docs)
- [ ] `docs/development.md` — how to run locally (make dev), how to seed data (make db-seed), how to add a new view/page, how to add a new watched directory to the sync service
- [ ] All docs are accurate against the implemented code (not the plan — the actual code)

## Notes
- Architecture diagram should show: markdown files → sync watcher → SQLite → FastAPI → React frontend
- Don't duplicate the ADRs — reference them from docs
- Keep docs concise and task-oriented
