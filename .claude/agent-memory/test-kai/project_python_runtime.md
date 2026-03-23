---
name: python_runtime_for_tests
description: The conda base Python lacks aiosqlite; tests must use the framework Python at /usr/local/bin/python3.13
type: project
---

Backend tests require the framework Python build, not the conda base Python.

**Why:** The conda base Python at `/opt/anaconda3/bin/python3.13` does not have `aiosqlite` (or other backend deps) installed. The package is installed in the framework Python at `/usr/local/bin/python3.13`. Running pytest from the conda Python silently skips or errors on all async DB tests.

**How to apply:** Always run backend pytest with `/usr/local/bin/python3.13 -m pytest ...` from the project root when testing anything in `src/backend/`. Note this for qa-vera in every handoff message.
