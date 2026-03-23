# TICKET-032 — Board Page Spec

> Produced by des-iris, 2026-03-22.
> Reference: `docs/design/system.md`
> Sources audited: `src/frontend/src/pages/Board.tsx`, `src/frontend/src/components/TicketCard.tsx`, `src/frontend/src/components/TicketDrawer.tsx`, `src/frontend/src/components/MessageThread.tsx`

---

## 1. Layout Structure

The Board page (`/board`) is a **full-height** page. It does not use standard page padding. The kanban columns fill the available height and scroll horizontally.

```
main.flex.flex-col.h-full
  header.px-4.py-3.border-b.border-border.flex.items-center.justify-between  [always visible]
  [error state — conditional]
  [loading skeleton — conditional]
  [kanban columns — conditional]
  TicketDrawer  [portal-like, fixed position, always mounted when ticket selected]
```

### Page header

```
header.px-4.py-3.border-b.border-border.flex.items-center.justify-between
  h1.text-base.font-semibold.text-foreground   "Board"          ← GAP: should be text-lg
  p.text-xs.text-muted-foreground              "N tickets · N blocked"
    (only when !loading && !error)
```

### Kanban board region

```
div.flex.gap-3.flex-1.overflow-x-auto.px-4.py-4.min-h-0
  role="region" aria-label="Kanban board"
  KanbanColumn × 5  (Backlog, Sprint, In Progress, Review, Done)
```

### KanbanColumn

```
section.flex.flex-col.min-w-[220px].max-w-xs.w-full.flex-1
  rounded-lg.border.border-border.bg-muted/20
  aria-label="{col.label} column, {count} tickets"

  ColumnHeader
  ol.role="list".flex.flex-col.gap-2.p-2.overflow-y-auto  (when !collapsed)
    li
      TicketCard
    OR
    li.py-4.text-center.text-xs.text-muted-foreground.italic  "No tickets"
```

### ColumnHeader

```
div.flex.items-center.justify-between.gap-2.px-3.py-2.border-b.border-border
  h2.text-xs.font-semibold.uppercase.tracking-wide.text-muted-foreground  "{label}"
  div.flex.items-center.gap-2
    span[count pill]  (see system.md §5)
    button[collapse toggle]  (Done column only)
```

---

## 2. Component Inventory

### TicketCard

```
article.role="button".tabIndex={0}
  group relative flex flex-col gap-2 rounded-md border bg-card p-3 text-left text-sm
  cursor-pointer transition-colors
  hover:border-border/80 hover:bg-accent/30
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1

  Blocked variant: border-border border-l-4 border-l-red-500  (+ inline style for safety)
  Normal variant:  border-border
```

Structure:
1. Top row: ID badge + priority dot + optional blocked indicator
2. Title: `font-medium leading-snug text-foreground line-clamp-2`
3. Footer (when assigned): `flex items-center gap-2 mt-auto pt-1` — agent name + ModelBadge

**ID badge:**
```
shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs font-mono text-muted-foreground
```

**Priority dot:**
```
h-2 w-2 rounded-full shrink-0
critical: bg-red-600
high:     bg-red-500
medium:   bg-yellow-400
low:      bg-green-400
```

**Blocked indicator (top row, right):**
```
ml-auto flex items-center gap-1 text-red-400 text-xs font-medium
  SVG icon (h-3.5 w-3.5) + "Blocked"
```

### TicketDrawer

Slide-in panel from the right. See system.md §10 for the overlay + panel structure.

**Header section** (`px-6 py-4 border-b border-border`):
- ID badge (monospace muted)
- Priority badge (colored, system.md §5)
- Blocked badge (conditional, `bg-red-900/60 text-red-300 border border-red-700/40 rounded-full px-2 py-0.5 text-xs`)
- Ticket title: `text-base font-semibold text-foreground leading-snug`
- Close button (top right)

**Body sections** (`px-6 py-4 flex flex-col gap-6`):
1. Details — `dl.grid.grid-cols-2.gap-x-4.gap-y-2.text-sm`: Status, Assigned to (+ ModelBadge), Created by, Depends on (conditional)
2. Acceptance Criteria — checklist (conditional, parsed from body markdown)
3. KB References — monospace pill list (conditional)
4. Related ADRs — list of `rounded-md border border-border bg-card p-2.5` items (conditional)
5. Message Thread — `MessageThread` component

### MessageThread

Renders the message list for the selected ticket inside the drawer. Uses `MessageRow` (system.md §12).

### Loading skeleton (ColumnsSkeleton)

```
div.flex.gap-3.flex-1.overflow-x-auto.px-4.py-4.min-h-0
  div[per column].flex-1.min-w-[220px].rounded-lg.border.border-border.bg-muted/20.h-64.animate-pulse
```

---

## 3. Gap Analysis

| # | Location | Issue | Severity |
|---|---|---|---|
| 1 | Board page header `h1` | Uses `text-base font-semibold` instead of the standard `text-lg font-semibold` (system.md §2). | **High** |
| 2 | Board error state | Uses `px-4 py-6 text-sm text-red-400` inline text. Does not use the standard error block pattern (`rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive`, `role="alert"`). Raw `text-red-400` violates the semantic token rule. | **High** |
| 3 | TicketCard hover | Uses `hover:border-border/80` which reduces the border opacity on hover. With a dark theme at `bg-accent/30`, this makes the border nearly invisible on hover. Consider `hover:border-border` (no opacity change) or `hover:border-accent`. | Medium |
| 4 | Collapsed Done column | When the Done column is collapsed, the `ol` is not rendered (not just hidden). This is correct behavior but the collapse toggle button should have a more explicit visual affordance. Currently it only has the chevron; no tooltip or visible label on mobile. | Low |
| 5 | Board header `text-foreground` | Explicitly sets `text-foreground` on `h1`, while other page headers rely on inherited foreground. Minor inconsistency — no visual difference but adds noise. | Low |
| 6 | TicketDrawer max-width | `sm:max-w-xl md:max-w-2xl` — this makes the drawer full-width on mobile, which is correct. Consistent with system.md §10. | None |
| 7 | Acceptance criteria checkbox | Renders a read-only visual checkbox (not an `<input type="checkbox">`). This is correct; the checkbox should not be interactive. Accessible via `role="img"` + `aria-label`. | None |

---

## 4. Reference Component Definitions

### Board page header — corrected

```
header.px-4.py-3.border-b.border-border.flex.items-center.justify-between
  h1.text-lg.font-semibold    "Board"
  p.text-xs.text-muted-foreground  "{N} tickets · {N} blocked"
```

Change `text-base` to `text-lg` on the `h1`.

### Board error state — corrected

Replace the current inline error text with the standard error block:

```
div.px-4.py-3
  div.rounded-md.border.border-destructive/40.bg-destructive/10.px-4.py-3.text-sm.text-destructive
    role="alert"
    "Failed to load board: {error.message}"
```

### TicketCard hover — corrected border

```
hover:border-border hover:bg-accent/30
```

Remove `hover:border-border/80`. On dark theme, reduced-opacity borders disappear against dark backgrounds.

---

## 5. States Summary

| State | Trigger | Visual |
|---|---|---|
| Loading | `ticketsLoading` | ColumnsSkeleton (5 column-shaped pulse blocks) |
| Error | `ticketsError` | Inline red text (current, non-standard — see Gap 2) |
| Loaded | `!ticketsLoading && !ticketsError` | 5 KanbanColumns with TicketCards |
| Drawer closed | `!drawerOpen` | Board only |
| Drawer open | `drawerOpen && ticket` | Overlay + TicketDrawer slide-in from right |

### Column states

| State | Visual |
|---|---|
| Has tickets | List of TicketCards |
| Empty | `py-4 text-center text-xs text-muted-foreground italic` "No tickets" |
| Collapsed (Done only) | Header only, no list rendered |

---

## 6. URL / Deep Linking

The board supports `?ticket=TICKET-NNN` query parameter for direct linking. On mount, if the param is present, the drawer opens immediately for that ticket. On drawer close, the param is cleared (`setSearchParams({}, { replace: true })`). This is correct behavior and requires no design changes.
