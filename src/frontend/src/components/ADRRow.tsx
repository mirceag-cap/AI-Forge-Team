import { cn } from "@/lib/utils";
import type { ADR } from "@/lib/types";

// ─── Status badge configuration ───────────────────────────────────────────────

const STATUS_LABEL: Record<ADR["status"], string> = {
  accepted: "Accepted",
  proposed: "Proposed",
  superseded: "Superseded",
  deprecated: "Deprecated",
};

const STATUS_BADGE: Record<ADR["status"], string> = {
  accepted: "bg-green-900/50 text-green-300 border border-green-700/40",
  proposed: "bg-blue-900/50 text-blue-300 border border-blue-700/40",
  superseded: "bg-orange-900/50 text-orange-300 border border-orange-700/40",
  deprecated: "bg-zinc-800/60 text-zinc-400 border border-zinc-700/40",
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface ADRRowProps {
  adr: ADR;
  onClick: (adr: ADR) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Table row for a single ADR in the desktop list view.
 * Clicking the row opens the ADRDrawer with full markdown content.
 *
 * Accessibility:
 * - Keyboard-activatable via Enter/Space on the row button
 * - Status badge uses text label, not color alone, to signal state
 */
export default function ADRRow({ adr, onClick }: ADRRowProps) {
  const statusLabel = STATUS_LABEL[adr.status] ?? adr.status;
  const statusBadge =
    STATUS_BADGE[adr.status] ??
    "bg-muted text-muted-foreground border border-border";

  // Format date for display (e.g. "Mar 22, 2026")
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
      onClick={() => onClick(adr)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(adr);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open ADR ${adr.id}: ${adr.title}`}
    >
      {/* ADR ID */}
      <td className="px-4 py-3 whitespace-nowrap">
        <span className="font-mono text-xs text-muted-foreground">{adr.id}</span>
      </td>

      {/* Title */}
      <td className="px-4 py-3 text-sm font-medium text-foreground">
        {adr.title}
      </td>

      {/* Date */}
      <td className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">
        <time dateTime={adr.date}>{formatDate(adr.date)}</time>
      </td>

      {/* Status badge */}
      <td className="px-4 py-3 whitespace-nowrap">
        <span
          className={cn("rounded-full px-2 py-0.5 text-xs font-medium", statusBadge)}
          aria-label={`Status: ${statusLabel}`}
        >
          {statusLabel}
        </span>
      </td>
    </tr>
  );
}
