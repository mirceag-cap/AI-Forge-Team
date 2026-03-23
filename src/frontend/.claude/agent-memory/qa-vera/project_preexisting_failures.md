---
name: Pre-existing test suite failures
description: Known pre-existing test failures in messages.integration.test.tsx and parse-error-banner.integration.test.tsx — not introduced by any specific ticket
type: project
---

6 failures in `messages.integration.test.tsx` and 14 failures in `parse-error-banner.integration.test.tsx` are pre-existing failures, documented in TICKET-015c QA verdict and confirmed again in TICKET-031c.

**Why:** These failures were present before TICKET-015 work and have not been addressed by any subsequent ticket. They are unrelated to Process page work.

**How to apply:** When running `npx vitest run` on the full suite and seeing these failures, do not flag them as regressions unless the ticket under review touched Messages or ParseErrorBanner components. Confirm scope by checking the ticket's filesystem_scope.
