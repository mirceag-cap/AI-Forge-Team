import { cn } from "@/lib/utils";
import ModelBadge from "@/components/ModelBadge";
import type { Ticket } from "@/lib/types";

// Priority dot colors — color is never the only signal (text label via aria-label)
const PRIORITY_DOT: Record<string, string> = {
  high: "bg-red-500",
  critical: "bg-red-600",
  medium: "bg-yellow-400",
  low: "bg-green-400",
};

const PRIORITY_LABEL: Record<string, string> = {
  high: "High priority",
  critical: "Critical priority",
  medium: "Medium priority",
  low: "Low priority",
};

interface TicketCardProps {
  ticket: Ticket;
  /** Agent model string, if assigned — used to render the model badge */
  agentModel?: string;
  onClick: (id: string) => void;
}

/**
 * Read-only Kanban ticket card.
 * - Shows ID badge, title, priority dot, assigned agent + model badge, blocked indicator.
 * - Blocked tickets get a red left border and a blocked icon.
 * - Fully keyboard-accessible: role="button", Enter/Space triggers onClick.
 */
export default function TicketCard({ ticket, agentModel, onClick }: TicketCardProps) {
  const isBlocked = ticket.blocked;
  const priorityDot = PRIORITY_DOT[ticket.priority] ?? "bg-zinc-400";
  const priorityLabel = PRIORITY_LABEL[ticket.priority] ?? `${ticket.priority} priority`;

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick(ticket.id);
    }
  }

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`${ticket.id}: ${ticket.title}${isBlocked ? " — blocked" : ""}`}
      onClick={() => onClick(ticket.id)}
      onKeyDown={handleKeyDown}
      className={cn(
        "group relative flex flex-col gap-2 rounded-md border bg-card p-3 text-left text-sm",
        "cursor-pointer transition-colors",
        "hover:border-border/80 hover:bg-accent/30",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        // Blocked: thick red left border; otherwise normal border
        isBlocked
          ? "border-border border-l-4 border-l-red-500"
          : "border-border"
      )}
      // Inline style for the left border color on blocked tickets
      // (ensures the red left border is applied even when tailwind-merge resolves conflicts)
      style={isBlocked ? { borderLeftColor: "rgb(239 68 68)" } : undefined}
    >
      {/* Top row: ID badge + priority dot */}
      <div className="flex items-center gap-2">
        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs font-mono text-muted-foreground">
          {ticket.id}
        </span>

        {/* Priority dot — color + aria-label so color is never the sole signal */}
        <span
          className={cn("h-2 w-2 rounded-full shrink-0", priorityDot)}
          aria-label={priorityLabel}
          role="img"
        />

        {/* Blocked icon — only rendered when blocked */}
        {isBlocked && (
          <span
            className="ml-auto flex items-center gap-1 text-red-400 text-xs font-medium"
            aria-label="Blocked"
          >
            {/* Simple block icon using SVG */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
                clipRule="evenodd"
              />
            </svg>
            Blocked
          </span>
        )}
      </div>

      {/* Ticket title */}
      <p className="font-medium leading-snug text-foreground line-clamp-2">
        {ticket.title}
      </p>

      {/* Footer: assigned agent + model badge */}
      {ticket.assigned_to && (
        <div className="flex items-center gap-2 mt-auto pt-1">
          <span className="text-xs text-muted-foreground truncate">
            {ticket.assigned_to}
          </span>
          {agentModel && (
            <ModelBadge model={agentModel} />
          )}
        </div>
      )}
    </article>
  );
}
