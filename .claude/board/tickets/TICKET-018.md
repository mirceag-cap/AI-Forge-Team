---
id: TICKET-018
title: Security Audit
status: backlog
blocked: false
assigned_to: sec-knox
created_by: pm-ada
priority: high
depends_on:
  - TICKET-017
filesystem_scope:
  - security/findings/
kb_refs:
  - security-012
on_complete:
  - pm-ada
---

## Context
Pre-launch security audit of the dashboard. The dashboard has one write path
(POST /api/process/{id}/review) and reads from SQLite populated by a sync watcher.

## Acceptance criteria
- [ ] Review POST /api/process/{id}/review for path traversal — can an attacker write to arbitrary files by manipulating the proposal ID?
- [ ] Review POST /api/process/{id}/review for YAML injection — can malicious frontmatter be injected via the reviewed_at write?
- [ ] Review CORS configuration — is it locked to the expected origin?
- [ ] Review all SQLite queries for SQL injection (parameterized queries required)
- [ ] Review markdown parsing for injection vectors (malicious frontmatter that could affect sync or API)
- [ ] Review file watcher for symlink attacks — can a symlink in watched dirs cause reading/writing outside project root?
- [ ] Findings written to security/findings/TICKET-018-security.md
- [ ] Verdict: PASS, PASS WITH NOTES, or FAIL with specific remediation steps

## Notes
- The proposal ID maps to a filename — this is the highest-risk vector (path traversal)
- All other endpoints are read-only from SQLite — lower risk
- Sync watcher runs with the same permissions as the user — no privilege escalation concern
