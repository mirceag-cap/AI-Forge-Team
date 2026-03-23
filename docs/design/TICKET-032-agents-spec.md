# TICKET-032 — Agents Page Spec

> Produced by des-iris, 2026-03-22.
> Reference: `docs/design/system.md`
> Sources audited: `src/frontend/src/pages/Agents.tsx`, `src/frontend/src/components/AgentRow.tsx`, `src/frontend/src/components/AgentCard.tsx`, `src/frontend/src/components/ModelBadge.tsx`, `src/frontend/src/components/AgentStatusIndicator.tsx`

---

## 1. Layout Structure

The Agents page (`/agents`) is a standard scrollable page.

```
main.p-4.md:p-6.flex.flex-col.gap-4.min-h-0
  [page header row]
  [loading state — conditional]
  [error state — conditional]
  [empty state — conditional]
  [desktop table — md:block, hidden below md]
  [mobile card list — md:hidden]
```

### Page header row

```
div.flex.items-center.justify-between.gap-4
  h1.text-lg.font-semibold          "Agents"
  p.text-sm.text-muted-foreground   "N agent(s)"   (only when data is available)
    aria-live="polite"
```

### Desktop layout (md+)

Horizontal scroll wrapper with rounded bordered table.

```
div.hidden.md:block.overflow-x-auto.rounded-lg.border.border-border
  table.w-full.text-sm  aria-label="Agents"
    thead
      tr.border-b.border-border.bg-muted/40.text-left.text-xs.text-muted-foreground.uppercase.tracking-wide
        th[scope=col].px-4.py-3.font-medium  "Name"
        th[scope=col].px-4.py-3.font-medium  "Model"
        th[scope=col].px-4.py-3.font-medium  "Status"
        th[scope=col].px-4.py-3.font-medium  "Current ticket"
        th[scope=col].px-4.py-3.font-medium  "Last run"
        th[scope=col].px-4.py-3.font-medium.text-center  aria-label="Inbox count"  "Inbox"
    tbody
      AgentRow × N
```

### Mobile layout (<md)

```
ul.flex.flex-col.gap-3.md:hidden  aria-label="Agents"
  li
    AgentCard × N
```

---

## 2. Component Inventory

### AgentRow (desktop table row)

```
tr.border-b.border-border.hover:bg-muted/30.transition-colors
  td.px-4.py-3.whitespace-nowrap
    Link /messages?agent={id}
      font-medium text-foreground hover:text-primary underline-offset-2 hover:underline
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded
  td.px-4.py-3.whitespace-nowrap
    ModelBadge
  td.px-4.py-3.whitespace-nowrap
    AgentStatusIndicator
  td.px-4.py-3.whitespace-nowrap.text-sm
    Link /board?ticket={id}  OR  span.text-muted-foreground "—"
  td.px-4.py-3.whitespace-nowrap.text-sm.text-muted-foreground
    time  formatted timestamp OR "—"
  td.px-4.py-3.whitespace-nowrap.text-sm.text-center
    span.inline-flex...bg-primary/20.text-primary  (when count > 0)
    OR span.text-muted-foreground "0"
```

### AgentCard (mobile card)

```
article.rounded-lg.border.border-border.bg-card.p-4.flex.flex-col.gap-3
  Header row: div.flex.items-start.justify-between.gap-2
    Link (agent name) + ModelBadge
  Status: div.flex.items-center.gap-2
    AgentStatusIndicator
  Meta grid: dl.grid.grid-cols-2.gap-x-4.gap-y-2.text-sm
    "Current ticket" dt/dd
    "Inbox" dt/dd
    "Last run" dt/dd  (col-span-2)
```

### ModelBadge

See system.md §5. Shape: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium`.

### AgentStatusIndicator

See system.md §5. Dot + label inline. `animate-ping` for active status.

### Inbox count badge

When `inbox_count > 0`:
```
inline-flex items-center justify-center min-w-[1.5rem] h-6 rounded-full
bg-primary/20 text-primary text-xs font-semibold px-1.5
```

When `inbox_count === 0`: `span.text-muted-foreground "0"` (table) or `span.text-muted-foreground.text-xs "0"` (card)

Note: the table uses `h-6` and the card uses `h-5` for the inbox count badge. These should be unified (see Gap 1).

---

## 3. Gap Analysis

| # | Location | Issue | Severity |
|---|---|---|---|
| 1 | Inbox count badge | `h-6` in table row, `h-5` in card. Inconsistent badge height across the two views. | Low |
| 2 | AgentCard — meta label style | Uses `text-xs text-muted-foreground uppercase tracking-wide` for `dt` elements. This matches the system's "drawer section label" pattern. Consistent. | None |
| 3 | AgentRow — last run cell | Uses `td.text-sm.text-muted-foreground` wrapping a `<time>`. The system doesn't define a specific pattern for inline timestamps in table cells. This is correct usage. | None |
| 4 | Loading state | Uses centered `py-12` text spinner, not a skeleton. The Overview page uses skeleton cards. No skeleton is defined for list/table pages. This is acceptable given the table structure. | None |
| 5 | AgentCard — header row | `flex.items-start` is used; for a name + badge pairing `items-center` would be more visually balanced. | Low |
| 6 | Agent name link | In AgentCard uses `font-semibold`; in AgentRow uses `font-medium`. These should be consistent (`font-medium` preferred per system.md body text pattern). | Low |

---

## 4. Reference Component Definitions

### Inbox count badge — unified

Use a single size for both table and card contexts:

```
inline-flex items-center justify-center min-w-[1.5rem] h-5 rounded-full
bg-primary/20 text-primary text-xs font-semibold px-1.5
```

(Use `h-5` — matches the card, and is more appropriate for the `text-xs` content.)

### AgentCard — corrected header row

```
div.flex.items-center.justify-between.gap-2
  Link (agent name): font-semibold text-foreground hover:text-primary ...
  ModelBadge
```

Change `items-start` to `items-center` for visual alignment.

### Agent name link — unified style

Both AgentRow and AgentCard should use:
```
font-medium text-foreground hover:text-primary underline-offset-2 hover:underline
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded
```

---

## 5. States Summary

| State | Trigger | Visual |
|---|---|---|
| Loading | `loading` (any load, not first-only) | Centered `py-12` "Loading…" text, `role="status"` |
| Error | `error && !loading` | Destructive error banner (system.md §7) |
| Empty | `!loading && !error && data?.length === 0` | Centered `py-12` "No agents found." text |
| Loaded | `data?.length > 0` | Desktop table + mobile card list |

Note: the Agents page shows loading state on every poll cycle (not just first load), unlike Overview which suppresses the skeleton once data is present. This means the table will briefly disappear on each 5-second refresh. This is a UX gap — see Gap note below.

### Additional gap — Loading state on poll refresh

**Issue:** `{loading && <Spinner/>}` with no `!data` guard means the table hides every 5 seconds during polling.
**Recommended fix:** Render content if `data` exists, regardless of `loading`. Only show spinner when `loading && !data`.

---

## 6. Responsive Summary

| Breakpoint | Layout |
|---|---|
| < md (767px) | Mobile card list only (table hidden) |
| md+ (768px+) | Desktop table only (card list hidden) |
