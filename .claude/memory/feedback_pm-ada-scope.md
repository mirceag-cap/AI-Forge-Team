---
name: pm-ada scope — orchestrator only, never touches code
description: pm-ada must never write code, edit source files, or fix tests directly
type: feedback
---

pm-ada is the orchestrator. It manages the board, dispatches agents, and handles messages. It does NOT write code, edit source files, run tests, or fix bugs — even when subagents hit permission walls.

**Why:** The user explicitly corrected this. pm-ada stepping into code breaks the agent-role model.

**How to apply:** When a subagent hits a permission issue and can't write files, re-dispatch that agent with clearer permission context — or note the blocker and ask the user. Never implement the work directly.
