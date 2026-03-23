# TICKET-032 — Messages Page Spec

> Produced by des-iris, 2026-03-22.
> Reference: `docs/design/system.md`
> Sources audited: `src/frontend/src/pages/Messages.tsx`, `src/frontend/src/components/MessageRow.tsx`, `src/frontend/src/components/TypeBadge.tsx`

---

## 1. Layout Structure

The Messages page (`/messages`) is a **full-height** two-column layout. The left column (inbox) is scrollable; the right column (thread panel) is a fixed-width slide-in that appears when a ticket thread is active.

```
main.flex.h-full.min-h-0.overflow-hidden
  ── Inbox column ──
  div.flex-1.flex.flex-col.gap-4.p-4.md:p-6.overflow-y-auto.min-w-0
    [page header row]
    [loading state — conditional]
    [error state — conditional]
    [empty state — conditional]
    [agent sections — conditional]

  ── Thread panel ── (conditional, when activeTicketId is set)
  ThreadPanel.w-full.md:w-96
```

### Page header row

```
div.flex.items-center.justify-between.gap-4.flex-wrap
  div.flex.items-center.gap-3
    h1.text-lg.font-semibold          "Messages"
    [agent filter pill — conditional]
  p.text-sm.text-muted-foreground     "{N} messages · {N} need reply"
    aria-live="polite" aria-atomic="true"
    (unread count shown in text-yellow-400 when > 0)
```

### Agent filter pill (when `?agent=` param is present)

```
span.rounded-full.bg-primary/20.text-primary.text-xs.font-medium.px-2.py-0.5
  "{agentId}"
```

### Agent sections list

```
div.flex.flex-col.gap-3
  div[per group].rounded-lg.border.border-border.bg-muted/10
    AgentSection
```

---

## 2. Component Inventory

### AgentSection

Collapsible section grouping all messages from one agent.

**Section header button** (full-width clickable):
```
button.w-full.flex.items-center.gap-2.px-3.py-2.rounded-md.text-left
  hover:bg-accent/40 transition-colors
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
  aria-expanded={bool} aria-controls={sectionId}

  Chevron SVG: h-3.5 w-3.5 text-muted-foreground, -rotate-90 when collapsed
  Agent name: font-semibold text-sm text-foreground
  Model badge: (inline styles — see Gap 1)
  Message count pill: (system.md §5 count pill)
  Unread count badge: bg-yellow-900/60 text-yellow-200 border border-yellow-700/40 px-1.5 py-0.5 text-xs (conditional)
```

**Message list:**
```
ol.role="list".flex.flex-col.gap-2.px-3.pt-1.pb-3
  li
    InboxMessageRow
```

### InboxMessageRow

Inbox-specific message card. Similar to `MessageRow` but with a ticket button instead of a ticket link, and inline `ModelBadge` styles instead of the `ModelBadge` component.

```
article.flex.flex-col.gap-1.5.rounded-md.border.bg-card.p-3.text-sm

Unread variant: border-yellow-700/60 border-l-2 border-l-yellow-500
Normal variant: border-border

  Row 1: div.flex.items-center.gap-2.flex-wrap
    Sender: font-medium text-foreground
    Model badge: (inline styles — see Gap 1)
    Recipient: text-muted-foreground text-xs
    Ticket button: rounded font-mono text-xs text-primary hover:underline
      aria-pressed={bool}  (pressed = active thread)
    Type badge: (inline styles — see Gap 2)
    Needs-reply: text-xs text-yellow-400 font-medium (conditional)
  Row 2: p.text-muted-foreground.leading-relaxed.whitespace-pre-wrap
  Row 3: time.text-xs.text-muted-foreground/60
```

### ThreadPanel

Slide-in from the right within the page layout (not a portal). Fixed width `md:w-96`, full-width on mobile.

```
aside.flex.flex-col.w-full.md:w-96.shrink-0.border-l.border-border
  bg-background h-full overflow-hidden

  Header: div.flex.items-center.justify-between.px-4.py-3.border-b.border-border.shrink-0
    h2.text-sm.font-semibold
      "Thread " + span.font-mono.text-primary  "{ticketId}"
    Close button (see system.md §10 close button pattern)

  Body: div.flex-1.overflow-y-auto.p-3
    [loading state]
    [error state]
    [empty state]
    [message list]: ol.role="list".flex.flex-col.gap-2
      li: MessageRow (showTicketLink=false)
```

---

## 3. Gap Analysis

| # | Location | Issue | Severity |
|---|---|---|---|
| 1 | `AgentSection` model badge | Duplicates `ModelBadge` inline styles (the `cn()` conditional chain for opus/sonnet/haiku colors) instead of using the `<ModelBadge>` component. This creates a maintenance burden — if model badge styles change, three places need updating. | **High** |
| 2 | `InboxMessageRow` model badge | Same issue as Gap 1 — inline duplication of `ModelBadge` styles. | **High** |
| 3 | `InboxMessageRow` type badge | Duplicates TypeBadge inline styles using a manual `cn()` chain instead of using the `<TypeBadge>` component. | **High** |
| 4 | ThreadPanel layout | ThreadPanel is rendered inline (not a portal). On mobile, when both columns are visible, the thread panel takes full width and pushes the inbox off-screen (no `overflow-hidden` on the parent collapses it). This is partially mitigated by `overflow-hidden` on `main`, but the inbox column content becomes inaccessible without closing the panel. A mobile "back" affordance or full-screen modal treatment is needed. | Medium |
| 5 | Unread count wording | `"N need reply"` — uses a grammatically awkward construction ("1 need reply" should be "1 needs reply"). The code has a ternary for this but applies it inversely: `need{unreadCount !== 1 ? "" : "s"}` which produces "needs" for 1 and "need" for many — this is actually correct. No bug. | None |
| 6 | Header unread indicator | Unread count appended to the message count text uses `text-yellow-400` for the inline `<span>`. This is a raw color class. It should be consistent with the yellow attention color documented in the system. `text-yellow-400` is permitted here as an attention signal. | Low |
| 7 | Agent section wrapper | Uses `bg-muted/10` which is lighter than `bg-muted/20` used in Kanban columns. This is intentional — the section wrapper is a subtle container, not a column surface. Acceptable but should be documented. | Info |
| 8 | Loading state — Messages | Shows loading state on every poll (no `!data` guard), same issue as Agents page. Table/content disappears every 5 seconds. | Medium |

---

## 4. Reference Component Definitions

### AgentSection — corrected model badge

Replace the inline conditional class chain with the `ModelBadge` component:

```
// In AgentSection header button, replace the <span className={cn(...)}> model badge with:
<ModelBadge model={group.model} />
```

### InboxMessageRow — corrected model and type badges

Replace inline styles with component calls:

```
// Model badge — replace inline <span> with:
<ModelBadge model={agentModel} />

// Type badge — replace inline <span> with:
<TypeBadge type={message.type} />
```

This brings `InboxMessageRow` into alignment with `MessageRow`, which already uses both components correctly.

### ThreadPanel — mobile treatment

On mobile (`< md`), when `activeTicketId` is set, the ThreadPanel should take full width and the inbox column should be visually hidden. This creates a two-step navigation on mobile: inbox → thread.

**Structural change needed:**
```
main.flex.h-full.min-h-0.overflow-hidden
  Inbox column: flex-1 ... [hide on mobile when thread active: hidden md:flex when activeTicketId]
  ThreadPanel: [full-width on mobile: w-full md:w-96]
```

Alternatively, the ThreadPanel can be promoted to a drawer (using the standard drawer pattern from system.md §10) for all screen sizes. This is the cleaner solution.

**Recommended approach:** Convert `ThreadPanel` to use the standard drawer pattern (overlay + fixed right panel). This avoids the mobile layout problem entirely and makes the interaction consistent with TicketDrawer and ADRDrawer.

---

## 5. States Summary

### Inbox column states

| State | Trigger | Visual |
|---|---|---|
| Loading | `loading` (any load) | Centered `py-12` "Loading…", `role="status"` |
| Error | `error && !loading` | Standard destructive error block |
| Empty (no messages) | `!loading && !error && visibleGroups.length === 0` | Centered `py-12` text ("No messages yet." or "No messages from {agent}.") |
| Loaded | `visibleGroups.length > 0` | Agent sections list |

### ThreadPanel states

| State | Trigger | Visual |
|---|---|---|
| Hidden | `activeTicketId === null` | Panel not rendered |
| Loading | `loading && activeTicketId` | Centered `py-8` "Loading…" |
| Error | `error && !loading` | Compact destructive error block (px-3 py-2) |
| Empty | `data?.length === 0` | Centered `py-8` "No messages for this ticket." |
| Loaded | `data?.length > 0` | MessageRow list |

---

## 6. URL / Filtering

Supports `?agent={agentId}` query parameter to filter to a single agent's messages. When active, a filter pill appears next to the heading. The filter is display-only (no clear button) — navigating away clears it.
