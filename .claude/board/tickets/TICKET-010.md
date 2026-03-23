---
id: TICKET-010
title: Frontend Layout + Nav
status: backlog
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: high
depends_on:
  - TICKET-007
filesystem_scope:
  - src/frontend/src/components/
  - src/frontend/src/pages/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Build the app shell: sidebar navigation with live badges, global components (ModelBadge,
parse error banner), and responsive layout. This is the frame all pages render within.

## Acceptance criteria
- [ ] Sidebar navigation with icons + labels: Overview, Agents, Board, Messages, ADRs, Process
- [ ] Live badges on nav items polling from `/api/overview`: unread message count on Messages, blocked ticket count on Board, pending proposal count on Process
- [ ] Badges update every 5 seconds via the usePolling hook
- [ ] Responsive: sidebar collapses to icon-only on small screens
- [ ] `ModelBadge` component — opus=purple, sonnet=blue, haiku=green — reusable everywhere an agent appears
- [ ] Global parse error alert banner at top of content area, reads from `/api/errors`, dismissible per session
- [ ] Dark mode applied by default (class on html element)
- [ ] Active nav item highlighted
- [ ] Unit/component tests for ModelBadge and Sidebar

## Notes
- Badge values come from the overview endpoint — single poll updates all badges
- ModelBadge should accept a `model` string prop and render the appropriate color + label
- Alert banner should show count of parse errors + "N files failed to parse" with expandable detail
