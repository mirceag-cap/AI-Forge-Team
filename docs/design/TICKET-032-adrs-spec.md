# TICKET-032 — ADRs Page Spec

> Produced by des-iris, 2026-03-22.
> Reference: `docs/design/system.md`
> Sources audited: `src/frontend/src/pages/ADRs.tsx`, `src/frontend/src/components/ADRRow.tsx`, `src/frontend/src/components/ADRDrawer.tsx`

---

## 1. Layout Structure

The ADRs page (`/adrs`) is a standard scrollable page.

```
main.p-4.md:p-6.flex.flex-col.gap-4.min-h-0
  [page header row]
  [search + filter controls]
  [loading state — conditional]
  [error state — conditional]
  [empty state — conditional]
  [desktop table — md:block, hidden below md]
  [mobile card list — md:hidden]
  ADRDrawer  [fixed, conditionally rendered]
```

### Page header row

```
div.flex.items-center.justify-between.gap-4.flex-wrap
  h1.text-lg.font-semibold            "ADRs"
  p.text-sm.text-muted-foreground     "{filtered} of {total} record(s)"
    aria-live="polite"
    (only when data is available)
```

### Search and filter controls

```
div.flex.flex-col.sm:flex-row.gap-2
  Search input (flex-1)
  Status filter dropdown
```

---

## 2. Component Inventory

### Search input

Standard form control from system.md §15.

```
div.relative.flex-1
  label[sr-only] "Search ADRs by title"
  SVG search icon: absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none
  input#adr-search[type=search]
    w-full rounded-md border border-border bg-card pl-9 pr-3 py-2 text-sm
    placeholder:text-muted-foreground text-foreground
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
```

### Status filter dropdown

Standard form control from system.md §15.

```
label[sr-only] "Filter by status"
select#adr-status-filter
  rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
  min-w-[160px]

Options: All statuses | Accepted | Proposed | Superseded | Deprecated
```

### Desktop table (md+)

See system.md §8.

```
div.hidden.md:block.overflow-x-auto.rounded-lg.border.border-border
  table.w-full.text-sm  aria-label="Architecture Decision Records"
    thead  [standard header row]
      th "ID" / "Title" / "Date" / "Status"
    tbody
      ADRRow × N
```

### ADRRow (desktop table row)

```
tr.border-b.border-border.hover:bg-muted/30.cursor-pointer.transition-colors
  role="button" tabIndex={0}

  td.px-4.py-3.whitespace-nowrap
    span.font-mono.text-xs.text-muted-foreground  "{adr.id}"
  td.px-4.py-3.text-sm.font-medium.text-foreground
    "{adr.title}"
  td.px-4.py-3.whitespace-nowrap.text-sm.text-muted-foreground
    time[dateTime]  formatted date
  td.px-4.py-3.whitespace-nowrap
    ADR status badge (see system.md §5)
```

### Mobile card list (<md)

```
ul.flex.flex-col.gap-3.md:hidden  aria-label="Architecture Decision Records"
  li
    ADRCard × N
```

### ADRCard (mobile card)

```
button.w-full.text-left.rounded-lg.border.border-border.bg-card.p-4
  flex flex-col gap-2 transition-colors
  hover:bg-muted/30 active:bg-muted/50
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring

  Row 1: div.flex.items-center.gap-2.flex-wrap
    span.font-mono.text-xs.text-muted-foreground  "{adr.id}"
    ADR status badge
    time.ml-auto.text-xs.text-muted-foreground  formatted date

  Row 2: p.text-sm.font-medium.text-foreground.leading-snug
    "{adr.title}"
```

### ADR status badge

See system.md §5.

| Status | Background | Text | Border | Shape |
|---|---|---|---|---|
| accepted | `bg-green-900/50` | `text-green-300` | `border-green-700/40` | `rounded-full px-2 py-0.5 text-xs font-medium` |
| proposed | `bg-blue-900/50` | `text-blue-300` | `border-blue-700/40` | same |
| superseded | `bg-orange-900/50` | `text-orange-300` | `border-orange-700/40` | same |
| deprecated | `bg-zinc-800/60` | `text-zinc-400` | `border-zinc-700/40` | same |

### ADRDrawer

Slide-in drawer from the right. Uses the standard drawer pattern (system.md §10).

The ADRDrawer component was not fully audited in this cycle (TICKET-032 scope is pages, not all drawers). A follow-up audit is needed. Key observations from the codebase context:
- Drawer renders full markdown content for the ADR
- Includes a link to the related ticket that navigates to `/board?ticket=<id>`
- Uses the same `sm:max-w-xl md:max-w-2xl` sizing as TicketDrawer

---

## 3. Gap Analysis

| # | Location | Issue | Severity |
|---|---|---|---|
| 1 | Loading state | Shows loading on every poll (no `!data` guard). Table disappears every 5 seconds during refresh. Same issue as Agents and Messages pages. | Medium |
| 2 | ADRCard — date position | Uses `ml-auto` on the date to push it right. This works on wide cards but on narrow mobile screens the date may overlap the status badge if the badge text is long. `flex-wrap` is applied to the row, so they will wrap — but the `ml-auto` may cause an unexpected empty line. | Low |
| 3 | ADRCard — status badge shape | Uses `rounded-full` (consistent with system.md). The ADRRow also uses `rounded-full`. Consistent. | None |
| 4 | Search + filter control sizing | Search input is `flex-1` (takes all available space). Status filter is a fixed `min-w-[160px]`. On mobile (below `sm`), these stack vertically (`flex-col sm:flex-row`), which is correct. On `sm+` they're side by side. The search input may be very wide and the dropdown very narrow. Consider adding a `max-w-xs` on the search for better proportions. | Low |
| 5 | Empty state message distinction | When data exists but no results match: "No ADRs match your search or filter." When no data at all: "No ADRs found." These are two distinct messages, handled correctly. | None |
| 6 | ADRDrawer — not audited | The ADRDrawer component's internal layout was not fully audited. A follow-up design spec will be needed if ADRDrawer is modified. | Info |

---

## 4. Reference Component Definitions

### Loading state — corrected

Both the initial load and subsequent polls should behave consistently. Implement the `!data` guard:

- Show the spinner only on first load (`loading && !data`)
- After first load: data remains visible while polling; no spinner

Spinner pattern (unchanged):
```
div.flex.items-center.justify-center.py-12.text-muted-foreground.text-sm
  role="status" aria-label="Loading ADRs"
  span  "Loading…"
```

### Search input maximum width (optional improvement)

```
div.relative.flex-1.max-w-sm   (add max-w-sm on sm+ screens only)
```

Apply: `relative flex-1 sm:max-w-sm`

This prevents the search from becoming excessively wide on large screens.

### ADRCard — date wrapping fix

```
// Row 1 structure — ensure date wraps below rather than colliding
div.flex.items-center.gap-2.flex-wrap.justify-between
  div.flex.items-center.gap-2  (id + badge)
  time.text-xs.text-muted-foreground  (right-aligned via justify-between)
```

---

## 5. States Summary

| State | Trigger | Visual |
|---|---|---|
| Loading | `loading` | Centered `py-12` "Loading…", `role="status"` |
| Error | `error && !loading` | Standard destructive error block |
| Empty (no data) | `!loading && !error && filtered.length === 0 && data.length === 0` | "No ADRs found." |
| Empty (filtered) | `!loading && !error && filtered.length === 0 && data.length > 0` | "No ADRs match your search or filter." |
| Loaded | `filtered.length > 0` | Desktop table + mobile cards |
| Drawer open | `drawerOpen && selectedAdr` | ADRDrawer overlay + panel |

---

## 6. Responsive Summary

| Breakpoint | Layout |
|---|---|
| < sm (639px) | Search and filter stacked vertically |
| sm+ (640px+) | Search and filter side by side |
| < md (767px) | Mobile card list |
| md+ (768px+) | Desktop table |

---

## 7. Filter Logic

- **Search**: client-side, matches `adr.title.toLowerCase().includes(q)`. Searches title only.
- **Status filter**: client-side, matches exact `adr.status` value.
- Both filters are applied together (AND logic).
- Count display shows `"{filtered} of {total} records"` at all times when data is available.
