# TICKET-032 — Process Page Spec

> Produced by des-iris, 2026-03-22.
> Reference: `docs/design/system.md`
> Sources audited: `src/frontend/src/pages/Process.tsx`, `src/frontend/src/components/ProcessRow.tsx`, `src/frontend/src/components/ProcessDrawer.tsx`

---

## 1. Layout Structure

The Process page (`/process`) is a standard scrollable page.

```
main.p-4.md:p-6.flex.flex-col.gap-4.min-h-0
  [page header row]
  [search + filter controls — 4 controls]
  [loading state — conditional]
  [error state — conditional]
  [empty state — conditional]
  [desktop table — md:block, hidden below md]
  [mobile card list — md:hidden]
  ProcessDrawer  [fixed, conditionally rendered]
```

### Page header row

```
div.flex.items-center.justify-between.gap-4.flex-wrap
  h1.text-lg.font-semibold            "Process"
  p.text-sm.text-muted-foreground     "{filtered} of {total} record(s)"
    aria-live="polite"
    (only when data is available)
```

### Search and filter controls

The Process page has **4 controls** compared to ADRs' 2. This is the most complex filter bar in the application.

```
div.flex.flex-col.sm:flex-row.gap-2.flex-wrap
  Search input (flex-1 min-w-[200px])
  Type filter dropdown (min-w-[160px])
  Requires Human filter dropdown (min-w-[160px])
  Reviewed filter dropdown (min-w-[160px])
```

---

## 2. Component Inventory

### Search input

Standard from system.md §15 with `min-w-[200px]`:

```
div.relative.flex-1.min-w-[200px]
  label[sr-only] "Search process records by description"
  SVG search icon (standard position)
  input#process-search[type=search]
    (standard classes, placeholder: "Search by description…")
```

### Type filter dropdown

```
label[sr-only] "Filter by type"
select#process-type-filter (standard classes)
Options: All types | Process | Architecture | KB
```

### Requires Human filter dropdown

```
label[sr-only] "Filter by human review requirement"
select#process-requires-human-filter (standard classes)
Options: All | Needs human | No human needed
```

### Reviewed filter dropdown

```
label[sr-only] "Filter by reviewed status"
select#process-reviewed-filter (standard classes)
Options: All | Reviewed | Not reviewed
```

### Desktop table (md+)

See system.md §8.

```
div.hidden.md:block.overflow-x-auto.rounded-lg.border.border-border
  table.w-full.text-sm  aria-label="Process Evolution Records"
    thead  [standard header row]
      th "ID" / "Affects" / "Date" / "Type"
    tbody
      ProcessRow × N
```

### ProcessRow (desktop table row)

```
tr.border-b.border-border.hover:bg-muted/30.cursor-pointer.transition-colors
  role="button" tabIndex={0}

  td.px-4.py-3.whitespace-nowrap
    span.font-mono.text-xs.text-muted-foreground  "{record.id}"
  td.px-4.py-3.text-sm.font-medium.text-foreground
    "{record.affects}"
  td.px-4.py-3.whitespace-nowrap.text-sm.text-muted-foreground
    time[dateTime]  formatted date
  td.px-4.py-3.whitespace-nowrap
    Process type badge (see system.md §5)
```

### Mobile card list (<md)

```
ul.flex.flex-col.gap-3.md:hidden  aria-label="Process Evolution Records"
  li
    ProcessCard × N
```

### ProcessCard (mobile card)

```
button.w-full.text-left.rounded-lg.border.border-border.bg-card.p-4
  flex flex-col gap-2 transition-colors
  hover:bg-muted/30 active:bg-muted/50
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring

  Row 1: div.flex.items-center.gap-2.flex-wrap
    span.font-mono.text-xs.text-muted-foreground  "{record.id}"
    Process type badge
    time.ml-auto.text-xs.text-muted-foreground  formatted date

  Row 2: p.text-sm.font-medium.text-foreground.leading-snug
    "{record.affects}"
```

### Process type badge

See system.md §5.

| Type | Background | Text | Border | Shape |
|---|---|---|---|---|
| process | `bg-blue-900/50` | `text-blue-300` | `border-blue-700/40` | `rounded-full px-2 py-0.5 text-xs font-medium` |
| architecture | `bg-purple-900/50` | `text-purple-300` | `border-purple-700/40` | same |
| kb | `bg-zinc-800/60` | `text-zinc-400` | `border-zinc-700/40` | same |

### ProcessDrawer

Slide-in drawer from the right. Uses the standard drawer pattern (system.md §10).

Key feature: "Mark as reviewed" action. The drawer contains a button to POST `/api/process/{id}/review`. On success, the `reviewed_at` field updates immediately in local state (optimistic-style update) without waiting for the next poll.

The ProcessDrawer component was not fully audited in this cycle. A follow-up audit is needed for the drawer's internal layout and the "Mark as reviewed" button styling.

---

## 3. Gap Analysis

| # | Location | Issue | Severity |
|---|---|---|---|
| 1 | Loading state | Shows loading on every poll (no `!data` guard). Content disappears every 5 seconds. Same systemic issue as Agents, ADRs, Messages pages. | Medium |
| 2 | Filter bar — 4 controls | On mobile (`< sm`), all 4 controls stack vertically. This creates a very tall filter bar that pushes content far down the screen. The `flex-wrap` helps on `sm+` but mobile UX is poor. | Medium |
| 3 | Type filter — client-side vs server-side | `typeFilter` and `search` are client-side. `requiresHuman` and `reviewed` are server-side (passed as query params to the API). This mixed approach means: server filters narrow the data, then client search/type filter further narrows. If the server returns 0 results due to filters, client search has nothing to search. The empty state message distinguishes these cases correctly. | Info |
| 4 | ProcessCard — same date issue as ADRCard | `ml-auto` on the date may cause wrapping on narrow screens. Same low-priority issue as ADRs. | Low |
| 5 | ProcessDrawer — Mark as reviewed | The "Mark as reviewed" button style is not audited. It may not follow the system button pattern. Needs follow-up. | Info |
| 6 | No "requires_human" visual indicator in table/card | The `requires_human` field is filterable but not visually surfaced in the table row or card. A user cannot tell at a glance which records need human review. | Medium |
| 7 | No "reviewed" visual indicator in table/card | Similarly, `reviewed_at` is filterable but not shown in the table or card. | Medium |

---

## 4. Reference Component Definitions

### Filter bar — mobile improvement

The filter bar should collapse into a single "Filters" toggle on mobile, expanding to show all controls. Alternatively, stack the controls but wrap them with reduced height using `gap-1.5` on mobile and `gap-2` on `sm+`.

**Minimal fix** (no new components needed):
```
div.flex.flex-col.sm:flex-row.gap-2.flex-wrap
  // Each select: min-w-[140px] on mobile (slightly narrower)
  // Search: flex-1 min-w-full sm:min-w-[200px]
```

**Full fix** — add a disclosure pattern:
```
div.flex.items-center.justify-between
  "Filters" label
  button.text-xs.text-primary  "Show / Hide"

div[hidden when collapsed].flex.flex-col.sm:flex-row.gap-2.flex-wrap
  [all 4 controls]
```

### Process record rows — visibility indicators

Add visual indicators for `requires_human` and `reviewed_at` fields.

**Table row (additional cell or inline indicator):**

Add two small status dots or badges after the type badge in the last column, or add a fifth column "Review" with two indicators:

```
// Requires human indicator
span.inline-flex.items-center.gap-1.text-xs
  dot: h-2 w-2 rounded-full bg-yellow-400  (requires human = true)
  dot: h-2 w-2 rounded-full bg-muted-foreground  (requires human = false)
  sr-only: "Requires human review" / "No human review needed"

// Reviewed indicator
span.inline-flex.items-center.gap-1.text-xs
  dot: h-2 w-2 rounded-full bg-green-400  (reviewed)
  dot: h-2 w-2 rounded-full bg-muted-foreground  (not reviewed)
  sr-only: "Reviewed" / "Not reviewed"
```

**Mobile card — additional meta row:**
```
// In the card, add a row below the title:
div.flex.items-center.gap-3.text-xs.text-muted-foreground
  [requires_human indicator]
  [reviewed indicator]
```

---

## 5. States Summary

| State | Trigger | Visual |
|---|---|---|
| Loading | `loading` | Centered `py-12` "Loading…", `role="status"` |
| Error | `error && !loading` | Standard destructive error block |
| Empty (no data) | `!loading && !error && filtered.length === 0 && data.length === 0` | "No process records found." |
| Empty (filtered) | `!loading && !error && filtered.length === 0 && data.length > 0` | "No records match your search or filter." |
| Loaded | `filtered.length > 0` | Desktop table + mobile cards |
| Drawer open | `drawerOpen && selectedRecord` | ProcessDrawer overlay + panel |

---

## 6. Responsive Summary

| Breakpoint | Layout |
|---|---|
| < sm (639px) | All 4 filter controls stacked vertically (UX concern, see Gap 2) |
| sm+ (640px+) | Filter controls wrap into rows (`flex-wrap`) |
| < md (767px) | Mobile card list |
| md+ (768px+) | Desktop table |

---

## 7. Filter Logic

Two filter layers:

**Server-side (query params to API):**
- `requires_human` — `true` | `false` | omitted (all)
- `reviewed` — `true` | `false` | omitted (all)

**Client-side (applied to API response):**
- `search` — matches `record.affects.toLowerCase().includes(q)` (description field)
- `typeFilter` — matches exact `record.type` value

The `queryKey` array includes both server-side filter values so the polling hook re-fetches when they change: `["process", requiresHuman, reviewed]`.
