---
id: TICKET-NNN
title: [title]
status: backlog          # backlog | sprint | in_progress | review | done
blocked: false           # boolean flag — can be true in any status
assigned_to: [agent-id]
created_by: pm-ada
priority: [high|medium|low]
depends_on: []
filesystem_scope:
  - [exact paths agent may write to]
kb_refs:
  - [article-id]
on_complete:
  - pm-ada
  - [next agent]
---

## Context
[What needs to be done and why — enough for the agent to understand intent]

## Acceptance criteria
- [ ] [specific, testable criterion]
- [ ] [specific, testable criterion]

## Notes
[Anything else the agent needs — links, related tickets, constraints]
