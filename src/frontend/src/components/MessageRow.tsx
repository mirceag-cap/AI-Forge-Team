import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import ModelBadge from "@/components/ModelBadge";
import TypeBadge from "@/components/TypeBadge";
import type { Message } from "@/lib/types";

interface MessageRowProps {
  message: Message;
  /** Model string for the sender agent — passed in from the parent's agent map */
  agentModel?: string;
  /**
   * Whether to show the ticket ID as a link.
   * Pass false when rendered inside a ticket-scoped thread where the ID is obvious.
   * Defaults to true.
   */
  showTicketLink?: boolean;
  /**
   * "Unread" in the MVP sense: requires_response=true and type is question or blocker.
   * The parent computes this and passes it in to keep this component pure.
   */
  unread?: boolean;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Displays a single message with:
 * - sender agent name + model badge
 * - ticket ID link (optional)
 * - message type badge (color-coded via TypeBadge)
 * - "needs reply" indicator when requires_response and type is question/blocker
 * - timestamp
 * - message body
 *
 * Highlighted (left border accent) when unread=true.
 *
 * Reusable in Messages page inbox view AND TicketDrawer thread.
 */
export default function MessageRow({
  message,
  agentModel,
  showTicketLink = true,
  unread = false,
}: MessageRowProps) {
  const formattedTime = formatTimestamp(message.timestamp);

  return (
    <article
      className={cn(
        "flex flex-col gap-1.5 rounded-md border bg-card p-3 text-sm",
        unread
          ? "border-yellow-700/60 border-l-2 border-l-yellow-500"
          : "border-border"
      )}
      aria-label={`Message from ${message.from_agent}`}
    >
      {/* Row 1: sender, model badge, ticket link, type badge, needs-reply */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Sender */}
        <span className="font-medium text-foreground">{message.from_agent}</span>

        {/* Model badge — only when model info is available */}
        {agentModel && <ModelBadge model={agentModel} />}

        {/* Arrow + recipient */}
        <span className="text-muted-foreground text-xs">
          &rarr; {message.to_agent}
        </span>

        {/* Ticket link */}
        {showTicketLink && (
          <Link
            to={`/board?ticket=${encodeURIComponent(message.ticket_id)}`}
            className={cn(
              "rounded font-mono text-xs text-primary hover:underline underline-offset-2",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
            aria-label={`Open ticket ${message.ticket_id} on the board`}
          >
            {message.ticket_id}
          </Link>
        )}

        {/* Type badge — pushed to the right */}
        <span className="ml-auto">
          <TypeBadge type={message.type} />
        </span>

        {/* Needs-reply indicator */}
        {unread && (
          <span
            className="text-xs text-yellow-400 font-medium"
            aria-label="Requires response"
          >
            needs reply
          </span>
        )}
      </div>

      {/* Row 2: message body */}
      <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
        {message.body}
      </p>

      {/* Row 3: timestamp */}
      <time
        dateTime={message.timestamp}
        className="text-xs text-muted-foreground/60"
      >
        {formattedTime}
      </time>
    </article>
  );
}
