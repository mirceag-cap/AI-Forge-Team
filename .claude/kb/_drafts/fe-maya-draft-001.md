---
title: Keep integration test mocks in sync with type changes
id: fe-maya-draft-001
author: fe-maya
status: draft
---

## Pattern

When TypeScript types change to match backend shapes, integration test fixtures
must also be updated — they will silently use stale field names otherwise.

## The bug

After TICKET-009-fix updated all types to match backend response shapes, integration
tests in `usePolling-api.integration.test.tsx` still used old field names in their
fixture objects (`role`, `current_ticket`, `from`, `to`, `ticket`, `deciders`, etc.).
TypeScript didn't catch this because the fixtures were typed loosely or as `unknown`.

The mocks also returned bare payloads (`[...agents...]`) after `apiGet()` was
introduced to unwrap `{data, error}` envelopes — 16 tests broke silently.

## Rule

When `src/frontend/src/lib/types.ts` changes:
1. Search all `__tests__/` files for fixture objects using the changed type
2. Update field names in all fixtures
3. If `api.*()` envelope handling changes, update `mockFetchSuccess` to match

## Discovered

During TICKET-020 and TICKET-026. Type fixes in TICKET-009-fix were not propagated
to integration test fixtures.
