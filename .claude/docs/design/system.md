# Design System
_Maintained by des-iris. Read before implementing any UI._
_Last updated: [date]_

---

## Foundations

### Colors

```
Background
  primary:   zinc-950   ← page background
  secondary: zinc-900   ← card background
  elevated:  zinc-800   ← elevated surfaces, dropdowns
  overlay:   zinc-950/80 ← modal backdrops

Border
  default:   zinc-800
  hover:     zinc-700
  focus:     zinc-600

Text
  primary:   zinc-100
  secondary: zinc-400
  muted:     zinc-600
  disabled:  zinc-700

Semantic
  success:   green-400
  warning:   amber-400
  error:     red-400
  info:      blue-400
```

### Model badge colors

| Model | Background | Text |
|---|---|---|
| opus | purple-500/20 | purple-400 |
| sonnet | blue-500/20 | blue-400 |
| haiku | green-500/20 | green-400 |

### Agent status colors

| Status | Color | Treatment |
|---|---|---|
| running | green-400 | animated pulse dot |
| idle | zinc-500 | static dot |
| blocked | red-400 | static dot |
| review | amber-400 | static dot |

### Ticket priority colors

| Priority | Color |
|---|---|
| high | red-400 |
| medium | amber-400 |
| low | zinc-400 |
| normal | zinc-400 |

---

## Spacing scale

Use only these values. No exceptions.

```
4px  (space-1)  ← tight internal padding
8px  (space-2)  ← default internal padding
12px (space-3)  ← comfortable internal padding
16px (space-4)  ← card padding
24px (space-6)  ← section spacing
32px (space-8)  ← large section spacing
48px (space-12) ← page section spacing
```

---

## Typography

```
Page title:       text-xl font-semibold text-zinc-100
Section header:   text-xs font-medium text-zinc-400 uppercase tracking-wider
Card title:       text-sm font-medium text-zinc-100
Body:             text-sm text-zinc-300
Muted:            text-xs text-zinc-500
Code / ID:        font-mono text-xs text-zinc-400
Badge text:       text-xs font-medium
```

---

## Border radius

```
Dot / avatar:     rounded-full
Badge / tag:      rounded
Button / input:   rounded-md
Card:             rounded-xl
Drawer / modal:   rounded-xl (top only for bottom drawers)
```

---

## Components

### Card

```tsx
<div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4
                hover:border-zinc-700 transition-colors cursor-pointer">
```

Hover state: border lightens to zinc-700
Active/selected: border-zinc-600 + bg-zinc-800/50

### Badge — model

```tsx
// opus
<span className="bg-purple-500/20 text-purple-400 text-xs font-medium px-2 py-0.5 rounded">
  opus
</span>

// sonnet
<span className="bg-blue-500/20 text-blue-400 text-xs font-medium px-2 py-0.5 rounded">
  sonnet
</span>

// haiku
<span className="bg-green-500/20 text-green-400 text-xs font-medium px-2 py-0.5 rounded">
  haiku
</span>
```

### Badge — status

```tsx
// running
<span className="flex items-center gap-1.5 text-xs text-green-400">
  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
  running
</span>

// idle
<span className="flex items-center gap-1.5 text-xs text-zinc-500">
  <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
  idle
</span>
```

### Badge — priority

```tsx
// high
<span className="text-xs font-medium text-red-400">high</span>

// medium
<span className="text-xs font-medium text-amber-400">medium</span>
```

### Sidebar nav item

```tsx
// default
<a className="flex items-center gap-3 px-3 py-2 rounded-md text-sm
              text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800
              transition-colors">

// active
<a className="flex items-center gap-3 px-3 py-2 rounded-md text-sm
              text-zinc-100 bg-zinc-800">
```

### Nav badge (unread count)

```tsx
<span className="ml-auto text-xs font-medium bg-blue-500/20
                 text-blue-400 px-1.5 py-0.5 rounded">
  3
</span>
```

### Drawer

```tsx
// Overlay
<div className="fixed inset-0 bg-zinc-950/80 z-40" />

// Panel (right side)
<div className="fixed right-0 top-0 h-full w-[480px]
                bg-zinc-900 border-l border-zinc-800
                z-50 overflow-y-auto p-6">
```

### Table

```tsx
<table className="w-full text-sm">
  <thead>
    <tr className="border-b border-zinc-800">
      <th className="text-left text-xs font-medium text-zinc-500
                     uppercase tracking-wider pb-3">
        Column
      </th>
    </tr>
  </thead>
  <tbody className="divide-y divide-zinc-800/50">
    <tr className="hover:bg-zinc-800/30 transition-colors">
      <td className="py-3 text-zinc-300">Value</td>
    </tr>
  </tbody>
</table>
```

### Empty state

```tsx
<div className="flex flex-col items-center justify-center
                py-16 text-center">
  <p className="text-sm font-medium text-zinc-400 mb-1">
    No [items] yet
  </p>
  <p className="text-xs text-zinc-600">
    [Explanation of when items will appear]
  </p>
</div>
```

### Loading state

```tsx
// Skeleton card
<div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4
                animate-pulse">
  <div className="h-4 bg-zinc-800 rounded w-1/2 mb-3" />
  <div className="h-3 bg-zinc-800 rounded w-1/3" />
</div>
```

### Error / parse error banner

```tsx
<div className="flex items-center gap-3 px-4 py-3
                bg-red-500/10 border border-red-500/20
                rounded-lg text-sm text-red-400">
  <span>⚠</span>
  <span>[Error message]</span>
</div>
```

---

## Patterns

### Polling indicator
When data is being polled (5s interval), show a subtle
last-updated timestamp in muted text. No spinner needed.

```tsx
<span className="text-xs text-zinc-600">
  Updated {timeAgo}
</span>
```

### Kanban column header

```tsx
<div className="flex items-center gap-2 mb-4">
  <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
    BACKLOG
  </span>
  <span className="text-xs text-zinc-600 bg-zinc-800
                   px-1.5 py-0.5 rounded font-mono">
    3
  </span>
</div>
```

### Blocked ticket indicator

```tsx
// Red left border on blocked tickets
<div className="border-l-2 border-red-500 pl-3">
```

### Keyboard navigation
All interactive elements must have:
- visible focus ring: `focus-visible:ring-2 focus-visible:ring-zinc-400`
- logical tab order
- escape to close drawers/modals

---

## Page layout

```tsx
// App shell
<div className="flex h-screen bg-zinc-950 text-zinc-100">
  <Sidebar />  // w-56, fixed left
  <main className="flex-1 overflow-auto p-6">
    {children}
  </main>
</div>
```

Sidebar width: 224px (w-56)
Main content max-width: none (full width)
Page padding: 24px (p-6)

---

_des-iris updates this document with every new pattern discovered._
_fe-maya reads this before implementing any UI ticket._
_New patterns require des-iris approval before being added._
