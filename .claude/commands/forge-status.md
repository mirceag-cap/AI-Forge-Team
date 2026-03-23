Give me a full status snapshot of the AI Forge Team dashboard project.

Read `.claude/board/backlog.md` and then scan `.claude/board/tickets/` for all ticket files.

Report in this exact format:

## Forge Status Snapshot

### Completed
Table: ID | Title | Agent | Completed Date

### In Progress
Table: ID | Title | Agent | Notes

### Blocked
Table: ID | Title | Agent | Blocked By | Reason

### Ready (deps met, can start now)
Table: ID | Title | Agent | Depends On

### Waiting (deps not yet met)
Table: ID | Title | Agent | Waiting On

### Next Wave
Which tickets should be started next and which agents would run them. Note any parallelization opportunities.

---

To build this report:
1. Read `.claude/board/backlog.md` for the current state
2. Cross-reference with ticket files in `.claude/board/tickets/` for details
3. Check `.claude/board/messages/` for any recent handoffs or blockers
4. Flag any inconsistencies between backlog.md and ticket file statuses
