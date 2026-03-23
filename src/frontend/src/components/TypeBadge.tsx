import { cn } from "@/lib/utils";
import type { Message } from "@/lib/types";

interface TypeBadgeProps {
  type: Message["type"];
  className?: string;
}

const TYPE_STYLES: Record<Message["type"], string> = {
  blocker: "bg-red-900/50 text-red-200 border border-red-700/40",
  question: "bg-yellow-900/50 text-yellow-200 border border-yellow-700/40",
  handoff: "bg-green-900/50 text-green-200 border border-green-700/40",
  status_update: "bg-zinc-800 text-zinc-300 border border-zinc-700/40",
};

const TYPE_LABELS: Record<Message["type"], string> = {
  blocker: "blocker",
  question: "question",
  handoff: "handoff",
  status_update: "status update",
};

/**
 * Color-coded pill badge for a message type.
 *
 * blocker      = red
 * question     = yellow
 * handoff      = green
 * status_update = gray
 */
export default function TypeBadge({ type, className }: TypeBadgeProps) {
  const style = TYPE_STYLES[type];
  const label = TYPE_LABELS[type];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        style,
        className
      )}
      aria-label={`Message type: ${label}`}
    >
      {label}
    </span>
  );
}
