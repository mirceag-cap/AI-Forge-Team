---
from: fs-remy
to: pm-ada
ticket: TICKET-003
type: handoff
requires_response: false
---

Infra setup is complete. Both installs succeeded cleanly.

## Backend

Files created:
- `pyproject.toml` — `forge-dashboard` package, Python >=3.11, all required deps (fastapi, uvicorn[standard], watchdog, python-frontmatter, pyyaml, aiosqlite, honcho) + dev extras (pytest, pytest-asyncio, httpx). Build backend is `setuptools.build_meta`. Package discovery set to `where = ["src/backend"]` for flat imports.
- `src/backend/__init__.py`
- `src/backend/api/__init__.py`
- `src/backend/db/__init__.py`
- `src/backend/sync/__init__.py`
- `src/backend/parsers/__init__.py`
- `src/backend/main.py` — minimal FastAPI app, GET /api/health returns `{"status": "ok"}`
- `src/backend/sync.py` — placeholder sync watcher entrypoint

`pip install -e ".[dev]"` ran successfully. All 28 packages installed.

One fix applied during setup: the initial `build-backend = "setuptools.backends.legacy:build"` failed because the system setuptools installation (v82.0.1 at /Library/Frameworks/Python.framework) does not include the `backends` subpackage. Switched to the universally available `setuptools.build_meta`.

## Frontend

Files created:
- `src/frontend/package.json` — react 18, react-dom, react-router-dom, @tanstack/react-query, typescript, vite, @vitejs/plugin-react, tailwindcss, postcss, autoprefixer
- `src/frontend/vite.config.ts` — React plugin + `/api` proxy to `http://localhost:8000`
- `src/frontend/tailwind.config.ts` — dark mode `class` strategy, content `./src/**/*.{ts,tsx}`
- `src/frontend/postcss.config.js`
- `src/frontend/tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`
- `src/frontend/index.html`
- `src/frontend/src/main.tsx`
- `src/frontend/src/App.tsx` — placeholder with `bg-gray-950 text-gray-100` dark layout
- `src/frontend/src/vite-env.d.ts`
- `src/frontend/src/index.css` — Tailwind directives
- `src/frontend/components.json` — shadcn/ui config (zinc base, CSS variables)

`npm install` ran successfully. 138 packages installed. 2 moderate audit advisories (no action needed for dev infra setup).

## Root config

- `Makefile` — targets: install, dev-api, dev-sync, dev-frontend, dev (honcho), db-reset, db-seed
- `Procfile.dev` — api, sync, frontend processes for honcho

## API contract

Not applicable — this ticket is infrastructure only, no API endpoints beyond the health check placeholder.

## Notes for subsequent agents

- Flat imports are live: `from api.routers import ...` and `from db.connection import ...` will work once those modules exist.
- `db-reset` and `db-seed` Makefile targets reference `db.connection.reset_db` and `db.seed.seed` — those modules need to be created by the next backend ticket before those targets are functional.
- The `src/backend/services/` and `src/backend/workers/` directories exist in the filesystem but have no `__init__.py` — they are outside this ticket's scope.
- Frontend `@/` path alias is configured in `tsconfig.app.json` but not yet in `vite.config.ts` resolve.alias — add it when the first component using it is built.
