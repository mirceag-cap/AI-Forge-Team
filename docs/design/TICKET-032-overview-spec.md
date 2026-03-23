# TICKET-032 — Overview Page Spec

> Produced by des-iris, 2026-03-22.
> Reference: `docs/design/system.md`
> Source audited: `src/frontend/src/pages/Overview.tsx`, `src/frontend/src/components/OverviewCard.tsx`

---

## 1. Layout Structure

The Overview page is the root route (`/`). It is a standard scrollable page using the shell's content area.

```
main.p-4.md:p-6.flex.flex-col.gap-6.min-h-0
  [page header row]
  [error state — conditional]
  [loading skeleton — conditional, first load only]
  [cards grid — conditional, when data available]
```

### Page header row

```
div.flex.items-center.justify-between.gap-4
  h1.text-lg.font-semibold          "Overview"
  p.text-xs.text-muted-foreground   "Loading…" | "Live · refreshes every 5s"
    aria-live="polite" aria-atomic="true"
```

### Cards grid

```
div.grid.grid-cols-1.sm:grid-cols-2.xl:grid-cols-4.gap-4
  OverviewCard (Agents)
  OverviewCard (Tickets)
  OverviewCard (Messages)
  OverviewCard (Proposals)
```

**Responsive behavior:**
- Mobile (default): 1 column, cards stack vertically
- sm (640px+): 2 columns
- xl (1280px+): 4 columns in a single row

---

## 2. Component Inventory

### OverviewCard

Reusable summary card. Full spec in system.md §14.

| Card | Icon | Primary value | Alert condition | Sub-stats |
|---|---|---|---|---|
| Agents | `Bot` | `agents.total` | never | running (green-400), idle (muted) |
| Tickets | `ClipboardList` | sum of all status counts | `tickets.blocked > 0` → "N blocked" | backlog, sprint, in_progress (blue-400), review (yellow-400), done (green-400) |
| Messages | `MessageSquare` | `messages.unread` | `messages.unread > 0` → "N unread" | none |
| Proposals | `Repeat2` | `proposals.pending_human` | `proposals.pending_human > 0` → "N awaiting review" | none |

Each card navigates on click/Enter/Space to its respective route.

### Loading skeleton

4 `div.h-32.rounded-lg.border.border-border.bg-card.animate-pulse` elements in the same grid.
Visible only during first load (data is undefined).
After first load, stale data continues to render while refreshing — no skeleton re-shown.

### Error banner

See system.md §7 error state pattern.

---

## 3. Gap Analysis

| # | Location | Issue | Severity |
|---|---|---|---|
| 1 | OverviewCard alert pill | Uses `bg-destructive/20 text-destructive` which renders as the dark red destructive color. For the Messages card the alert is `messages.unread > 0` which is not an error — it is an attention state. The alert styling conflates "error" with "attention". | Medium |
| 2 | OverviewCard sub-stats | `text-blue-400`, `text-yellow-400`, `text-green-400` are hardcoded inline in `Overview.tsx` as `colorClass` props. These are not documented in the design system. | Low |
| 3 | Tickets card | `value` is computed by summing `per_status` fields inline in the page. This is not a gap but should be noted: no total field from the API. | Info |
| 4 | Live indicator | Uses `text-xs text-muted-foreground`. The system standard for the polling indicator (system.md §7) matches this — no gap. | None |
| 5 | Overview gap-6 | The page uses `gap-6` between sections, while other pages use `gap-4`. This is intentional for the more spacious Overview layout and is documented in system.md §3. | None |

### Gap 1 detail — Alert pill semantics

The alert pill on all four cards uses `bg-destructive/20 text-destructive`. This works for "blocked" (Tickets) but is semantically wrong for "unread messages" and "pending proposals", which are attention states, not errors.

**Design decision:** Add an "attention" alert variant to the system.

---

## 4. Reference Component Definitions

### OverviewCard — Alert pill variants

Two alert variants must be supported:

**Error/blocked variant** (existing, for Tickets card — "N blocked"):
```
rounded-full bg-destructive/20 text-destructive text-xs font-semibold px-2 py-0.5
```

**Attention variant** (new, for Messages "N unread" and Proposals "N awaiting review"):
```
rounded-full bg-yellow-900/40 text-yellow-300 border border-yellow-700/40 text-xs font-semibold px-2 py-0.5
```

The `OverviewCard` component should accept an `alertVariant` prop: `"error" | "attention"`, defaulting to `"error"`.

**Updated Overview.tsx card definitions:**
- Agents card: no alert
- Tickets card: alert variant `"error"` (blocked = error state)
- Messages card: alert variant `"attention"` (unread = needs attention, not broken)
- Proposals card: alert variant `"attention"` (pending human review = needs attention)

### Sub-stat color tokens (to add to system.md)

These are the only permitted `colorClass` values for OverviewCard sub-stats:

| State | Class |
|---|---|
| Active / positive | `text-green-400` |
| In-progress / informational | `text-blue-400` |
| Warning / review-needed | `text-yellow-400` |
| Default (no color) | omit — inherits `text-muted-foreground` |

---

## 5. States Summary

| State | Trigger | Visual |
|---|---|---|
| Loading (first load) | `loading && !data` | 4 pulse skeleton cards in the same grid |
| Error | `error && !loading` | Destructive error banner above the grid |
| Loaded with data | `data` | 4 OverviewCard components |
| Polling refresh | `loading && data` | Cards remain visible, no skeleton; "Live · refreshes every 5s" text unchanged |
