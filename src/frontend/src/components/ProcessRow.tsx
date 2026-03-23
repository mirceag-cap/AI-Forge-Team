import { cn } from "@/lib/utils";
import type { Proposal } from "@/lib/types";

// ─── Type badge configuration ─────────────────────────────────────────────────
// Ticket acceptance criteria: improvement=blue, canonicalization=purple, observation=gray
// Mapped to backend type values: process=blue, architecture=purple, kb=gray

const TYPE_LABEL: Record<Proposal["type"], string> = {
  process: "Process",
  kb: "KB",
  architecture: "Architecture",
};

const TYPE_BADGE: Record<Proposal["type"], string> = {
  process: "bg-blue-900/50 text-blue-300 border border-blue-700/40",
  architecture: "bg-purple-900/50 text-purple-300 border border-purple-700/40",
  kb: "bg-zinc-800/60 text-zinc-400 border border-zinc-700/40",
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface ProcessRowProps {
  record: Proposal;
  onClick: (record: Proposal) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Table row for a single process evolution record in the desktop list view.
 * Clicking the row opens the ProcessDrawer with full markdown content.
 *
 * Accessibility:
 * - Keyboard-activatable via Enter/Space on the row button
 * - Type badge uses text label, not color alone, to signal state
 */
export default function ProcessRow({ record, onClick }: ProcessRowProps) {
  const typeLabel = TYPE_LABEL[record.type] ?? record.type;
  const typeBadge =
    TYPE_BADGE[record.type] ??
    "bg-muted text-muted-foreground border border-border";

  function formatDate(iso: string): string {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  return (
    <tr
      className={cn(
        "border-b border-border transition-colors",
        "hover:bg-muted/30 cursor-pointer"
      )}
      onClick={() => onClick(record)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(record);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open process record ${record.id}: ${record.affects}`}
    >
      {/* Record ID */}
      <td className="px-4 py-3 whitespace-nowrap">
        <span className="font-mono text-xs text-muted-foreground">{record.id}</span>
      </td>

      {/* Affects */}
      <td className="px-4 py-3 text-sm font-medium text-foreground">
        {record.affects}
      </td>

      {/* Date */}
      <td className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">
        <time dateTime={record.date}>{formatDate(record.date)}</time>
      </td>

      {/* Type badge */}
      <td className="px-4 py-3 whitespace-nowrap">
        <span
          className={cn("rounded-full px-2 py-0.5 text-xs font-medium", typeBadge)}
          aria-label={`Type: ${typeLabel}`}
        >
          {typeLabel}
        </span>
      </td>
    </tr>
  );
}
