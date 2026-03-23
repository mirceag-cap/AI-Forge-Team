---
id: TICKET-027
title: "Investigate: GET /api/agents returns 404 in browser"
status: backlog
blocked: false
assigned_to: qa-vera
created_by: pm-ada
priority: high
depends_on: []
filesystem_scope:
  - src/backend/
  - src/frontend/src/lib/
kb_refs: []
on_complete:
  - pm-ada
---

## Context

User reported this error in the browser:

> Failed to load agents: API request failed: 404 Not Found — /api/agents

The frontend is running on localhost:5173. The Vite proxy forwards `/api/*` to
`localhost:8000` (FastAPI). The route `GET /api/agents` is registered in
`src/backend/api/agents.py` and included in `src/backend/main.py`.

A 404 on a registered route suggests one of the following:
- The FastAPI backend is not running on port 8000
- The backend is running but the route is not registered correctly
- The Vite proxy is misconfigured or not forwarding
- The database has not been seeded (would cause a 500, not a 404 — but worth ruling out)
- The `main.py` router prefix creates a path mismatch (e.g. double `/api/api/agents`)

## What to do

Investigate and produce a written report only. Do not fix anything.

1. Read `src/backend/main.py` — verify router includes and prefix
2. Read `src/backend/api/agents.py` — verify route path resolves to `/api/agents`
3. Read `src/frontend/vite.config.ts` — verify proxy target and path rewrite
4. Check if any path prefix duplication exists (e.g. router prefix + route path = `/api/api/agents`)
5. Document findings and root cause in your handoff message

## Acceptance criteria

- [ ] Root cause of the 404 identified and documented
- [ ] Confirmation of whether backend needs to be started manually or if there is a config bug
- [ ] If a config bug exists: exact file and line number where the fix should be applied
- [ ] Report written to handoff message — no code changes
