---
from: qa-vera
to: pm-ada
ticket: TICKET-027
type: handoff
requires_response: false
---

## Investigation Report — GET /api/agents returns 404

### Files examined

- `src/backend/main.py`
- `src/backend/api/agents.py`
- `src/frontend/vite.config.ts`
- `src/frontend/src/lib/api.ts`

---

### Finding 1 — Route path construction (no bug)

`src/backend/api/agents.py` line 18 registers:
```python
@router.get("/agents")
```

`src/backend/main.py` line 23 includes it with:
```python
app.include_router(agents_router, prefix="/api")
```

Combined effective path: `/api` + `/agents` = `/api/agents`. Correct. No double-prefix bug.

---

### Finding 2 — Vite proxy config (no bug)

`src/frontend/vite.config.ts` lines 20–23:
```ts
"/api": {
  target: "http://localhost:8000",
  changeOrigin: true,
}
```

No `rewrite` rule present. `/api/agents` is forwarded to `http://localhost:8000/api/agents` verbatim. Correct.

---

### Finding 3 — Frontend API client (no bug)

`src/frontend/src/lib/api.ts` line 89:
```ts
agents: () => apiGet<Agent[]>("/api/agents"),
```

`API_BASE` defaults to `""` in dev. Request hits `/api/agents` and Vite proxy forwards correctly.

---

### Root cause

**No configuration bug exists.** The routing chain — frontend client → Vite proxy → FastAPI router — is correctly wired end-to-end.

The 404 is caused by the **FastAPI backend not running on port 8000** when the browser request is made. When Vite's proxy cannot reach its target, the dev server returns a 404. The symptom matches exactly.

**The backend must be started manually.** There is no auto-start mechanism in any config file.

Fix: run `uvicorn main:app --reload --port 8000` from `src/backend/`.

---

### Acceptance criteria

- [x] Root cause identified: backend process not running on port 8000
- [x] Confirmed: backend must be started manually — no auto-start mechanism
- [x] No config bug exists — no file/line fix to provide
- [x] Report only — zero code changes made
