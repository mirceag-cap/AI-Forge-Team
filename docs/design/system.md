# AI Forge Team — Design System

> **Single source of truth for all visual decisions.**
> Every ticket either uses existing patterns or adds new ones to this file first.
> Produced by des-iris. Last updated: 2026-03-22.

---

## 1. Theme

The application is **permanently dark-mode**. There is no light mode. The `dark` class is applied to `<html>` on mount via `useDarkMode()` in `App.tsx`.

### CSS Custom Properties (defined in `index.css`)

| Token | HSL Value | Purpose |
|---|---|---|
| `--background` | 240 10% 3.9% | Page background (near-black) |
| `--foreground` | 0 0% 98% | Primary text (near-white) |
| `--card` | 240 10% 3.9% | Card backgrounds (same as background) |
| `--card-foreground` | 0 0% 98% | Card text |
| `--muted` | 240 3.7% 15.9% | Muted surface (subtle gray) |
| `--muted-foreground` | 240 5% 64.9% | Secondary/dimmed text |
| `--accent` | 240 3.7% 15.9% | Hover/active state surfaces |
| `--accent-foreground` | 0 0% 98% | Text on accent surfaces |
| `--border` | 240 3.7% 15.9% | Borders |
| `--primary` | 0 0% 98% | Interactive foreground (white) |
| `--primary-foreground` | 240 5.9% 10% | Text on primary backgrounds |
| `--destructive` | 0 62.8% 30.6% | Error/danger red |
| `--destructive-foreground` | 0 0% 98% | Text on destructive |
| `--ring` | 240 4.9% 83.9% | Focus ring color |
| `--radius` | 0.5rem | Base border radius |

### Tailwind semantic color tokens

All page and component code must use these tokens, never raw Tailwind color classes for backgrounds/borders/text except where explicitly documented in Section 5 (Semantic Color Overrides).

- `bg-background` / `text-foreground` — root surface
- `bg-card` / `text-card-foreground` — card surfaces
- `bg-muted` / `text-muted-foreground` — subdued surfaces and secondary text
- `bg-accent` / `text-accent-foreground` — hover/active states
- `border-border` — all borders
- `text-primary` — interactive/link text
- `bg-destructive` / `text-destructive` — error states
- `ring-ring` — focus rings

---

## 2. Typography

| Use | Tailwind classes |
|---|---|
| Page heading | `text-lg font-semibold` |
| Section heading | `text-base font-semibold text-foreground` |
| Drawer section label | `text-xs font-semibold uppercase tracking-wide text-muted-foreground` |
| Table header | `text-xs font-medium uppercase tracking-wide text-muted-foreground` |
| Body / default | `text-sm text-foreground` |
| Secondary / meta | `text-sm text-muted-foreground` |
| Captions / timestamps | `text-xs text-muted-foreground/60` |
| Monospace IDs | `font-mono text-xs text-muted-foreground` |
| Primary value (stat card) | `text-3xl font-bold tabular-nums leading-none` |

---

## 3. Spacing and Layout

### Shell

```
min-h-screen bg-background text-foreground flex
  Sidebar: shrink-0 border-r border-border w-12 md:w-52 py-3
  Content area: flex flex-col flex-1 min-w-0
    ParseErrorBanner (global)
    <page content>
```

### Page padding

- Standard pages (scrollable): `p-4 md:p-6`
- Full-height pages (Board, Messages): `flex flex-col h-full` — no outer padding, inner sections own their padding

### Page header row

```
flex items-center justify-between gap-4
  h1 text-lg font-semibold
  [optional right-side meta text: text-sm text-muted-foreground]
```

### Section gap

- Between major sections within a page: `gap-6` (Overview) or `gap-4` (all other pages)

---

## 4. Breakpoints

Standard Tailwind breakpoints; no custom breakpoints are defined.

| Breakpoint | Min-width | Usage |
|---|---|---|
| (default) | 0px | Mobile — card/stack layouts |
| `sm` | 640px | Grid adjustments (e.g. 2-column Overview) |
| `md` | 768px | Switch from card to table, sidebar expands |
| `xl` | 1280px | 4-column Overview grid |

---

## 5. Semantic Color Overrides

These are deliberate, documented exceptions to the semantic-token-only rule. Raw Tailwind color classes are permitted in these specific contexts.

### Model badges

Used in `ModelBadge`, `AgentSection`, `InboxMessageRow`.

| Model | Background | Text | Border |
|---|---|---|---|
| opus | `bg-purple-900/60` | `text-purple-200` | `border-purple-700/50` |
| sonnet | `bg-blue-900/60` | `text-blue-200` | `border-blue-700/50` |
| haiku | `bg-green-900/60` | `text-green-200` | `border-green-700/50` |
| unknown | `bg-muted` | `text-muted-foreground` | `border-border` |

Shape: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium`

### Status badges (ADR)

| Status | Background | Text | Border |
|---|---|---|---|
| accepted | `bg-green-900/50` | `text-green-300` | `border-green-700/40` |
| proposed | `bg-blue-900/50` | `text-blue-300` | `border-blue-700/40` |
| superseded | `bg-orange-900/50` | `text-orange-300` | `border-orange-700/40` |
| deprecated | `bg-zinc-800/60` | `text-zinc-400` | `border-zinc-700/40` |

Shape: `rounded-full px-2 py-0.5 text-xs font-medium`

### Type badges (Process proposals)

| Type | Background | Text | Border |
|---|---|---|---|
| process | `bg-blue-900/50` | `text-blue-300` | `border-blue-700/40` |
| architecture | `bg-purple-900/50` | `text-purple-300` | `border-purple-700/40` |
| kb | `bg-zinc-800/60` | `text-zinc-400` | `border-zinc-700/40` |

Shape: `rounded-full px-2 py-0.5 text-xs font-medium`

### Message type badges (TypeBadge)

| Type | Background | Text | Border |
|---|---|---|---|
| blocker | `bg-red-900/50` | `text-red-200` | `border-red-700/40` |
| question | `bg-yellow-900/50` | `text-yellow-200` | `border-yellow-700/40` |
| handoff | `bg-green-900/50` | `text-green-200` | `border-green-700/40` |
| status_update | `bg-zinc-800` | `text-zinc-300` | `border-zinc-700/40` |

Shape: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium`

### Priority indicators (TicketCard)

| Priority | Dot color | Badge (drawer) background | Badge text | Badge border |
|---|---|---|---|---|
| critical | `bg-red-600` | `bg-red-800/60` | `text-red-200` | `border-red-600/50` |
| high | `bg-red-500` | `bg-red-900/50` | `text-red-300` | `border-red-700/40` |
| medium | `bg-yellow-400` | `bg-yellow-900/50` | `text-yellow-300` | `border-yellow-700/40` |
| low | `bg-green-400` | `bg-green-900/50` | `text-green-300` | `border-green-700/40` |

### Agent status indicators

| Status | Dot color | Animation |
|---|---|---|
| active | `bg-green-500` | `animate-ping` pulse |
| idle | `bg-muted-foreground` | none |
| blocked | `bg-red-500` | none |

Shape: `inline-flex items-center gap-1.5` with `h-2 w-2 rounded-full` dot

### Ticket blocked indicator

- TicketCard: `border-l-4 border-l-red-500` (overriding standard border)
- TicketDrawer: badge `bg-red-900/60 text-red-300 border border-red-700/40`
- InboxMessageRow (unread/blocker): `border-l-2 border-l-yellow-500` with `border-yellow-700/60`

### Nav badge pills (Sidebar)

`bg-primary text-primary-foreground text-xs font-semibold rounded-full h-5 min-w-[1.25rem] px-1`

### Count pills (Kanban column headers, agent section message counts)

`rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground`

### Agent filter pill (Messages page)

`rounded-full bg-primary/20 text-primary text-xs font-medium px-2 py-0.5`

---

## 6. Interactive Patterns

### Focus ring (universal)

All interactive elements must have: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`

Offset for cards/buttons on dark backgrounds: `focus-visible:ring-offset-2 focus-visible:ring-offset-background`

### Hover states

- Nav items: `hover:text-foreground hover:bg-accent/50`
- Nav item active: `bg-accent text-accent-foreground font-medium`
- Table rows: `hover:bg-muted/30 transition-colors`
- Cards (OverviewCard, ADRCard, ProcessCard): `hover:bg-muted/30 active:bg-muted/50`
- Collapse buttons: `hover:text-foreground hover:bg-accent/50`
- OverviewCard: `hover:bg-accent/40 hover:border-accent`

### Keyboard activation

Non-`<button>` interactive elements that simulate click behavior must implement:
```
role="button" tabIndex={0}
onKeyDown: Enter / Space → preventDefault + action
```

### Collapsible sections

Toggle button with:
- `aria-expanded={bool}`
- `aria-controls={sectionId}`
- Chevron SVG that rotates: `transition-transform` + `rotate-180` (collapsed) or no rotation (expanded)

---

## 7. State Patterns

All data-fetching pages follow this consistent state waterfall:

### Loading state

First load (no data yet):
```
flex items-center justify-center py-12 text-muted-foreground text-sm
role="status" aria-label="Loading [thing]"
```

Or skeleton cards (Overview):
```
h-32 rounded-lg border border-border bg-card animate-pulse
```

Or skeleton columns (Board):
```
flex-1 min-w-[220px] rounded-lg border border-border bg-muted/20 h-64 animate-pulse
```

### Error state

```
rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive
role="alert"
```

Content: `"Failed to load [thing]: [error.message]"`

### Empty state

```
flex items-center justify-center py-12 text-muted-foreground text-sm
role="status"
```

### Live polling indicator

```
text-xs text-muted-foreground aria-live="polite" aria-atomic="true"
```

Content: `"Live · refreshes every 5s"` (or agent/record count)

---

## 8. Tables (Desktop List Pattern)

Used in Agents, ADRs, Process. Breakpoint: hidden below `md`, shown `md:block`.

```
overflow-x-auto rounded-lg border border-border
  table w-full text-sm
    thead
      tr border-b border-border bg-muted/40 text-left text-xs text-muted-foreground uppercase tracking-wide
        th px-4 py-3 font-medium
    tbody
      tr border-b border-border hover:bg-muted/30 transition-colors cursor-pointer
        td px-4 py-3 ...
```

---

## 9. Cards (Mobile List Pattern)

Used in Agents, ADRs, Process. Breakpoint: shown below `md` (via `md:hidden` on list, no responsive class needed on cards).

Standard card container:
```
rounded-lg border border-border bg-card p-4 flex flex-col gap-[2-3] transition-colors
hover:bg-muted/30 active:bg-muted/50
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
```

---

## 10. Drawers

Drawers slide in from the right. Used in Board (TicketDrawer), ADRs (ADRDrawer), Process (ProcessDrawer).

### Overlay

```
fixed inset-0 z-40 bg-black/60 transition-opacity duration-200
open: opacity-100 pointer-events-auto
closed: opacity-0 pointer-events-none
aria-hidden="true"
onClick: close
```

### Panel

```
fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-background shadow-2xl
sm:max-w-xl md:max-w-2xl
transition-transform duration-200 ease-in-out
open: translate-x-0
closed: translate-x-full
role="dialog" aria-modal="true" aria-labelledby={headingId}
```

### Drawer header

```
flex items-start justify-between gap-4 border-b border-border px-6 py-4
```

### Drawer body

```
flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-6
```

### Drawer section label

```
text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3
```

### Close button

```
shrink-0 rounded-md p-1.5 text-muted-foreground
hover:bg-accent hover:text-foreground
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
```

### Accessibility requirements

- Focus trapped inside while open; returned to trigger on close
- Escape key closes
- Overlay click closes
- Focus moves to close button on open

---

## 11. Sidebar

```
nav aria-label="Main navigation"
  flex flex-col shrink-0 border-r border-border
  w-12 md:w-52 py-3

  Brand label: text-sm font-bold text-muted-foreground px-4 pb-3 (hidden on mobile via parent width)

  ul role="list" flex flex-col gap-0.5 px-2
    li
      NavLink:
        active:   bg-accent text-accent-foreground font-medium
        inactive: text-muted-foreground hover:text-foreground hover:bg-accent/50
        flex items-center gap-2.5 rounded-md px-2 py-2 text-sm transition-colors

        Icon: shrink-0 h-4 w-4 (Lucide)
        Label: hidden md:block truncate (visually hidden on mobile, sr-only always present)
        Badge pill: hidden md:flex ml-auto (see Section 5)
```

---

## 12. Message Components

### MessageRow

The shared message display unit. Used in Messages page (inside `InboxMessageRow`) and TicketDrawer (`MessageThread`).

Layout: `flex flex-col gap-1.5 rounded-md border bg-card p-3 text-sm`

Unread accent: `border-yellow-700/60 border-l-2 border-l-yellow-500`

Row 1: `flex items-center gap-2 flex-wrap`
- Sender: `font-medium text-foreground`
- ModelBadge (optional)
- Recipient arrow: `text-muted-foreground text-xs`
- Ticket link or button: `font-mono text-xs text-primary hover:underline`
- TypeBadge: `ml-auto`
- Needs-reply: `text-xs text-yellow-400 font-medium`

Row 2 (body): `text-muted-foreground leading-relaxed whitespace-pre-wrap`

Row 3 (timestamp): `text-xs text-muted-foreground/60`

---

## 13. Kanban Board

Column container:
```
flex flex-col min-w-[220px] max-w-xs w-full flex-1
rounded-lg border border-border bg-muted/20
```

Column header:
```
flex items-center justify-between gap-2 px-3 py-2 border-b border-border
  h2: text-xs font-semibold uppercase tracking-wide text-muted-foreground
  Count pill: (see Section 5)
  Collapse button: (for "Done" column only)
```

Ticket list:
```
ol role="list" flex flex-col gap-2 p-2 overflow-y-auto
```

Empty column message:
```
py-4 text-center text-xs text-muted-foreground italic
```

Board scroll wrapper:
```
flex gap-3 flex-1 overflow-x-auto px-4 py-4 min-h-0
role="region" aria-label="Kanban board"
```

---

## 14. Overview Cards

```
relative flex flex-col gap-3 rounded-lg border border-border bg-card p-4 cursor-pointer
transition-colors hover:bg-accent/40 hover:border-accent
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background
role="button" tabIndex={0}
```

Grid: `grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`

Structure:
1. Header row: icon `h-4 w-4 text-muted-foreground` + title `text-xs font-medium uppercase tracking-wide` + optional alert pill
2. Primary value: `text-3xl font-bold tabular-nums leading-none`
3. Sub-stats: `flex flex-wrap gap-x-3 gap-y-1` list of `text-xs text-muted-foreground`

Alert pill: `rounded-full bg-destructive/20 text-destructive text-xs font-semibold px-2 py-0.5`

---

## 15. Form Controls

### Search input

```
w-full rounded-md border border-border bg-card pl-9 pr-3 py-2 text-sm
placeholder:text-muted-foreground text-foreground
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
```

With left icon: `absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none`

### Select / dropdown

```
rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
min-w-[160px]
```

---

## 16. Accessibility Baseline

- All interactive elements have a visible focus ring (`focus-visible:ring-2 focus-visible:ring-ring`)
- Color is never the sole signal: every color indicator has an accompanying text label or `aria-label`
- Live regions use `aria-live="polite"` and `aria-atomic="true"`
- Status/loading states use `role="status"`, errors use `role="alert"`
- Tables use `scope="col"` on all `<th>` elements
- Icon-only buttons/links have `aria-label`; decorative icons have `aria-hidden="true"`
- Drawers use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`

---

## 17. Polling

All live data uses `usePolling` (wrapping `@tanstack/react-query`).

- Standard poll interval: **5 seconds**
- ADR background poll in Board page: **30 seconds** (less volatile data)
- `queryKey` must be unique per endpoint and include any filter parameters

---

## 18. Not Yet in the System

The following patterns exist in the codebase but have known gaps or inconsistencies documented in the per-page specs:

- Board page header uses `text-base font-semibold` instead of the standard `text-lg font-semibold` — see TICKET-032-board-spec.md
- Board error state uses `text-red-400` instead of the standard `text-destructive` error block pattern — see TICKET-032-board-spec.md
- Messages `InboxMessageRow` duplicates `ModelBadge` inline styles instead of using the `ModelBadge` component — see TICKET-032-messages-spec.md
- Messages `AgentSection` also duplicates `ModelBadge` inline styles — see TICKET-032-messages-spec.md
- The `ADRDrawer` and `ProcessDrawer` components have not been audited in this cycle; they will be covered in follow-up tickets
- No `ParseErrorBanner` design spec exists; deferred to a future audit
