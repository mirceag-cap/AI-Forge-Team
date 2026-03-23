---
id: TICKET-003
title: Infra Setup
status: backlog
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: high
depends_on: []
filesystem_scope:
  - pyproject.toml
  - Makefile
  - src/backend/__init__.py
  - src/backend/api/__init__.py
  - src/backend/db/__init__.py
  - src/backend/sync/__init__.py
  - src/backend/parsers/__init__.py
  - src/frontend/package.json
  - src/frontend/vite.config.ts
  - src/frontend/tailwind.config.ts
  - src/frontend/tsconfig.json
  - src/frontend/tsconfig.app.json
  - src/frontend/tsconfig.node.json
  - src/frontend/index.html
  - src/frontend/src/main.tsx
  - src/frontend/src/App.tsx
  - src/frontend/src/vite-env.d.ts
  - src/frontend/postcss.config.js
  - src/frontend/components.json
kb_refs: []
on_complete:
  - pm-ada
---

## Context
First ticket for the AI Forge Team Dashboard. Sets up the full project infrastructure:
Python backend (FastAPI + SQLite) and React frontend (Vite + Tailwind + shadcn/ui).
All subsequent tickets depend on this foundation being in place.

## Acceptance criteria
- [ ] `pyproject.toml` with dependencies: fastapi, uvicorn, watchdog, python-frontmatter, pyyaml, aiosqlite
- [ ] `package.json` with dependencies: react, react-dom, typescript, vite, tailwindcss, shadcn/ui, @tanstack/react-query, react-router-dom
- [ ] `vite.config.ts` with dev proxy to backend at localhost:8000
- [ ] `tailwind.config.ts` with dark mode class strategy
- [ ] `Makefile` with targets: dev-api, dev-sync, dev-frontend, dev (all three via honcho), db-reset, db-seed
- [ ] `npm install` succeeds
- [ ] `pip install -e .` succeeds
- [ ] Empty `__init__.py` files in all backend packages (api, db, sync, parsers)
- [ ] Frontend entry point renders a placeholder App component

## Notes
- Backend imports should be flat: `from api.routers import ...` not `from dashboard.api.routers import ...`
- The `dev` Makefile target should use honcho (add to pyproject.toml deps) to run all 3 processes
- Vite proxy config: `/api` → `http://localhost:8000`
