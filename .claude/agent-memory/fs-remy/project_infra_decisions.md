---
name: Forge Dashboard infra decisions
description: Key infrastructure decisions and gotchas from TICKET-003 initial setup
type: project
---

The project uses Python at /Library/Frameworks/Python.framework/Versions/3.13 (invoked via `pip` and `/Library/Frameworks/Python.framework/Versions/3.13/bin/python3`). There is also a Homebrew Python at /opt/homebrew/opt/python@3.13. The two are separate — `pip` uses the Library one.

The system setuptools 82.0.1 at that path does NOT include the `setuptools.backends` subpackage. Use `setuptools.build_meta` as the pyproject.toml build-backend, not `setuptools.backends.legacy:build`.

**Why:** `setuptools.backends` is only available in certain distribution builds of setuptools. The installed version on this machine is missing it despite being version 82.

**How to apply:** Always set `build-backend = "setuptools.build_meta"` in pyproject.toml for this project. Never use `setuptools.backends.legacy:build`.

Backend package discovery: `[tool.setuptools.packages.find]` with `where = ["src/backend"]` enables flat imports (`from api.routers import ...`).

Frontend `@/` alias is in tsconfig.app.json but NOT in vite.config.ts resolve.alias — must be added before first component using it is built.

`db-reset` and `db-seed` Makefile targets reference `db.connection.reset_db` and `db.seed.seed` which do not exist yet — they are placeholders for future backend tickets.
