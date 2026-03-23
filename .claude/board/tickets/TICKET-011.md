---
id: TICKET-011
title: Agent Grid Page
status: backlog
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-009
  - TICKET-010
filesystem_scope:
  - src/frontend/src/pages/
  - src/frontend/src/components/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Build the /agents page showing all agents in an information-dense grid/table view.

## Acceptance criteria
- [ ] Grid/table showing all agents: name, model badge, status indicator, current ticket (linked), last run timestamp, inbox count
- [ ] Status indicators: working = green pulse animation, idle = gray dot, blocked = red dot
- [ ] Clickable agent name navigates to /messages filtered by that agent
- [ ] Polls /api/agents at 5s interval
- [ ] Responsive — switches to card layout on small screens
- [ ] Component tests for AgentCard/AgentRow

## Notes
- Reuse ModelBadge from TICKET-010
- "Current ticket" should link to the Kanban board with that ticket's drawer open
- Empty state: "No agents found" (shouldn't happen with seed data, but handle gracefully)
