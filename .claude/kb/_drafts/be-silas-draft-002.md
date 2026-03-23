---
title: API contract ownership
id: be-silas-draft-002
author: be-silas
status: draft
---

## Pattern

Backend response shapes are the source of truth. TypeScript types on the frontend
must reflect backend shapes, not the other way around.

## Rationale

The backend owns the data model — it queries the DB, applies business logic, and
serializes the result. The frontend is a consumer. When a mismatch is found between
a backend response and a frontend type, the type is wrong, not the backend.

Discovered during TICKET-009c: qa-vera flagged field-name mismatches across all
entity types (e.g. `from_agent` vs `from`, `file_path` vs `file`). Resolution was
to update `src/frontend/src/lib/types.ts` to match backend shapes — not to change
any router or serializer.

## Rule

- be-silas defines response shapes in router files
- fe-maya reads those shapes and writes TypeScript types that match exactly
- If qa-vera finds a mismatch, fe-maya fixes the types
- be-silas never changes a response shape to satisfy a TypeScript type

## Application

Apply whenever backend and frontend types diverge. Check backend router response
shapes first before assuming the TypeScript type is correct.
