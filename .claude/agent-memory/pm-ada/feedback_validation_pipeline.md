---
name: Mandatory test + QA validation pipeline
description: Every builder ticket must have test-kai (b) and qa-vera (c) companion tickets before moving to done
type: feedback
---

Every builder ticket must pass through: build -> test-kai (b ticket) -> qa-vera (c ticket) -> done. No builder ticket moves to "done" until qa-vera passes it. No downstream ticket starts until its dependency's QA validation (c ticket) passes.

**Why:** Wave 3 (TICKET-006, TICKET-007) was shipped without any test-kai or qa-vera validation. The human caught this and stopped all work to fix the process. This was a serious process failure.

**How to apply:** When creating any new builder ticket, immediately create companion b (test-kai) and c (qa-vera) tickets. When a builder agent hands off, route to test-kai first, not to the next builder. Never mark a builder ticket as "done" -- it goes to "review" until the c ticket passes.
