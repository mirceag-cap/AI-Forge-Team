---
name: Python environment split
description: The conda base Python (/opt/anaconda3/bin/python) lacks aiosqlite; the framework Python at /Library/Frameworks/Python.framework/Versions/3.13/bin/python3 has all project deps installed.
type: project
---

The project's `pip install -e ".[dev]"` installs into `/Library/Frameworks/Python.framework/Versions/3.13/`, not the conda base.

**Why:** The user's shell default python is the conda base, which does not have aiosqlite or other project dependencies. Commands like `make db-seed` or `make db-reset` run via the framework Python because the Makefile uses `python` relative to whichever interpreter is active in the shell session that runs make.

**How to apply:** When running backend Python commands for verification, use `/Library/Frameworks/Python.framework/Versions/3.13/bin/python3` explicitly if the conda base is active and a module import fails. Flag this to qa-vera for environment setup notes.
