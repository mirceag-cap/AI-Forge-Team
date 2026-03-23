# Backlog
_pm-ada reads this on every activation. Keep it current._
_Last updated: 2026-03-22 (TICKET-035 arch change — SQLite removal)_

## Done
| ID | Title | Assigned To | Completed |
|---|---|---|---|
| TICKET-003 | Infra Setup | fs-remy | 2026-03-22 |
| TICKET-004 | Architecture ADRs | arch-leo | 2026-03-22 |
| TICKET-005 | DB Schema + Seed | be-silas | 2026-03-22 |
| TICKET-005b | Integration Tests: DB Schema + Seed | test-kai | 2026-03-22 |
| TICKET-005-fix | Fix Makefile Python interpreter | be-silas | 2026-03-22 |
| TICKET-005c | QA Validation: DB Schema + Seed | qa-vera | 2026-03-22 |
| TICKET-006 | Markdown Parsers | be-silas | 2026-03-22 |
| TICKET-006b | Integration Tests: Markdown Parsers | test-kai | 2026-03-22 |
| TICKET-006c | QA Validation: Markdown Parsers | qa-vera | 2026-03-22 |
| TICKET-007 | Frontend Scaffold | fe-maya | 2026-03-22 |
| TICKET-007b | Integration Tests: Frontend Scaffold | test-kai | 2026-03-22 |
| TICKET-007c | QA Validation: Frontend Scaffold | qa-vera | 2026-03-22 |
| TICKET-008 | Sync Watcher | be-silas | 2026-03-22 |
| TICKET-008b | Integration Tests: Sync Watcher | test-kai | 2026-03-22 |
| TICKET-008c | QA Validation: Sync Watcher | qa-vera | 2026-03-22 |
| TICKET-009 | FastAPI Routers | be-silas | 2026-03-22 |
| TICKET-009b | Integration Tests: FastAPI Routers | test-kai | 2026-03-22 |
| TICKET-009-fix | TypeScript types aligned to backend shapes | fe-maya | 2026-03-22 |
| TICKET-009c | QA Validation: FastAPI Routers | qa-vera | 2026-03-22 |
| TICKET-010 | Frontend Layout + Nav | fe-maya | 2026-03-22 |
| TICKET-010b | Integration Tests: Frontend Layout + Nav | test-kai | 2026-03-22 |
| TICKET-010c | QA Validation: Frontend Layout + Nav | qa-vera | 2026-03-22 |
| TICKET-011 | Agent Grid Page | fe-maya | 2026-03-22 |
| TICKET-011b | Integration Tests: Agent Grid Page | test-kai | 2026-03-22 |
| TICKET-011c | QA Validation: Agent Grid Page | qa-vera | 2026-03-22 |
| TICKET-012 | Kanban Board Page | fe-maya | 2026-03-22 |
| TICKET-012b | Integration Tests: Kanban Board Page | test-kai | 2026-03-22 |
| TICKET-012c | QA Validation: Kanban Board Page | qa-vera | 2026-03-22 |
| TICKET-013 | Messages Page | fe-maya | 2026-03-22 |
| TICKET-013b | Integration Tests: Messages Page | test-kai | 2026-03-22 |
| TICKET-013c | QA Validation: Messages Page | qa-vera | 2026-03-22 |
| TICKET-014 | ADR Log Page | fe-maya | 2026-03-22 |
| TICKET-014b | Integration Tests: ADR Log Page | test-kai | 2026-03-22 |
| TICKET-014c | QA Validation: ADR Log Page | qa-vera | 2026-03-22 |
| TICKET-015 | Process Page | fe-maya | 2026-03-22 |
| TICKET-016 | Overview Page | fe-maya | 2026-03-22 |
| TICKET-020 | Wire: Agent Grid → GET /api/agents | fs-remy | 2026-03-22 |
| TICKET-021 | Wire: Kanban Board → GET /api/tickets | fs-remy | 2026-03-22 |
| TICKET-023 | Wire: ADR Log → GET /api/adrs | fs-remy | 2026-03-22 |
| TICKET-026 | Fix API envelope unwrapping + test mocks | fe-maya | 2026-03-22 |
| TICKET-027 | Investigate: GET /api/agents 404 in browser | qa-vera | 2026-03-22 |
| TICKET-028 | Fix Sidebar TypeError: .blocked undefined | pm-ada | 2026-03-22 |
| TICKET-029 | Fix Board.tsx messages envelope bypass | fe-maya | 2026-03-22 |
| TICKET-029b | Integration Tests: Board messages envelope | test-kai | 2026-03-22 |
| TICKET-029c | QA Validation: Board messages envelope | qa-vera | 2026-03-22 |
| TICKET-015b | Integration Tests: Process Page | test-kai | 2026-03-22 |
| TICKET-016b | Integration Tests: Overview Page | test-kai | 2026-03-22 |
| TICKET-022 | Wire: Messages → GET /api/messages | fs-remy | 2026-03-22 |
| TICKET-015b | Integration Tests: Process Page | test-kai | 2026-03-22 |
| TICKET-015c | QA Validation: Process Page (FAIL — TICKET-031 created) | qa-vera | 2026-03-22 |
| TICKET-016b | Integration Tests: Overview Page | test-kai | 2026-03-22 |
| TICKET-016c | QA Validation: Overview Page | qa-vera | 2026-03-22 |
| TICKET-025 | Wire: Overview → GET /api/overview | fs-remy | 2026-03-22 |
| TICKET-015c | QA Validation: Process Page (FAIL → fixed by TICKET-031) | qa-vera | 2026-03-22 |
| TICKET-031 | Fix: Process Page — Mark as Reviewed write-back | fe-maya | 2026-03-22 |
| TICKET-031c | QA Re-validation: Process Page | qa-vera | 2026-03-22 |
| TICKET-024 | Wire: Process Page → GET /api/process | fs-remy | 2026-03-22 |

## In progress
| Priority | ID | Title | Assigned To | Notes |
|---|---|---|---|---|
| medium | TICKET-017 | Integration Tests (E2E) | test-kai | Dispatched 2026-03-22 |
| high | TICKET-032 | Design Audit + Per-Page Specs | des-iris | Dispatched 2026-03-22 |

## Cancelled / Superseded
| ID | Title | Superseded By | Notes |
|---|---|---|---|
| TICKET-033 | Fix Agent Status: Derive from Ticket Assignment | TICKET-035 | Status derivation logic incorporated into TICKET-035 |
| TICKET-033b | Integration Tests: Agent Status Derivation | TICKET-035b | Parent cancelled |
| TICKET-033c | QA Validation: Agent Status Derivation | TICKET-035c | Parent cancelled |

## Blocked
<!-- None -->

## Sprint (approved, ready to dispatch)
| Priority | ID | Title | Assigned To | Depends On | Notes |
|---|---|---|---|---|---|
| high | TICKET-035 | Remove SQLite + Sync Watcher; Read Markdown Directly | be-silas | — | Dispatch immediately on approval |

## Ready (approved, deps met — can start)
| Priority | ID | Title | Assigned To | Depends On |
|---|---|---|---|---|
| low | TICKET-030 | Fix pre-existing TS build errors (vite.config.ts + layout-nav test) | fe-maya | — |

## Waiting (deps not yet met)

### TICKET-035 chain (arch change — SQLite removal)
| Priority | ID | Title | Assigned To | Depends On |
|---|---|---|---|---|
| high | TICKET-035b | Integration Tests: Remove SQLite + Read Markdown | test-kai | TICKET-035 |
| high | TICKET-035c | QA Validation: Remove SQLite + Read Markdown | qa-vera | TICKET-035b |

### After TICKET-035c passes
| Priority | ID | Title | Assigned To | Depends On |
|---|---|---|---|---|
| high | TICKET-032 | Design Audit — des-iris writes handoff (6 specs done) | des-iris | TICKET-035c |
| medium | TICKET-034 | Change Polling Interval: 5s to 60s | fe-maya | TICKET-035c |
| medium | TICKET-034b | Integration Tests: Polling Interval Change | test-kai | TICKET-034 |
| medium | TICKET-034c | QA Validation: Polling Interval Change | qa-vera | TICKET-034b |

### End-of-pipeline tickets
| Priority | ID | Title | Assigned To | Depends On |
|---|---|---|---|---|
| medium | TICKET-017 | Integration Tests (E2E) | test-kai | TICKET-020-025 (all wiring) |
| high | TICKET-018 | Security Audit | sec-knox | TICKET-017 |
| low | TICKET-019 | Documentation | doc-hugo | TICKET-018 |

## Parallelization plan
<!-- Wave 1: TICKET-003 -- DONE -->
<!-- Wave 2: TICKET-004, TICKET-005 -- DONE -->
<!-- Wave 3: TICKET-006, TICKET-007 -- DONE (+ all b/c validation) -->
<!-- Wave 4: TICKET-008, TICKET-009, TICKET-010 -- DONE (+ all b/c validation) -->
<!-- Wave 5: TICKET-011--016 (fe-maya) + b/c validation per ticket -->
<!-- Wave 6: TICKET-020--025 (fs-remy wiring, can run in parallel pairs) -->
<!-- Wave 7: TICKET-017 (test-kai E2E) -->
<!-- Wave 8: TICKET-018 (sec-knox) -->
<!-- Wave 9: TICKET-019 (doc-hugo) -->
<!-- Sprint batch 2: TICKET-032 (des-iris, parallel), TICKET-033 CANCELLED (superseded by TICKET-035) -->
<!-- Arch change: TICKET-035 chain (be-silas->test-kai->qa-vera). After 035c: TICKET-032 resumes + TICKET-034 chain (fe-maya->test-kai->qa-vera) -->

## Process rules

### Build pipeline (established 2026-03-22)
Every builder ticket must pass through: build → test-kai (b ticket) → qa-vera (c ticket) → done.
No builder ticket moves to "done" until qa-vera passes it. No downstream ticket starts until its
dependency's QA validation (c ticket) passes.

### API contract rule (established 2026-03-22)
Backend defines the contract. Frontend reflects it. TypeScript types must match backend response
shapes exactly. If a type mismatch is found, fe-maya updates the types — not be-silas.

### Design pipeline (established 2026-03-22)
des-iris runs BEFORE fe-maya on all UI tickets.
Ticket flow for UI work: des-iris (spec + reference component) → fe-maya (build) → test-kai (b) → qa-vera (c)
fe-maya must read /docs/design/TICKET-NNN-spec.md before writing any UI code.
Exception: TICKET-016 already in flight before this rule was added — grandfathered.
