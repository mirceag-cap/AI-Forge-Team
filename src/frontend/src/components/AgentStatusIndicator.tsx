import { cn } from "@/lib/utils";
import type { Agent } from "@/lib/types";

interface AgentStatusIndicatorProps {
  status: Agent["status"];
  className?: string;
}

const STATUS_CONFIG: Record<
  Agent["status"],
  { label: string; dotClass: string; animate: boolean }
> = {
  active: {
    label: "Working",
    dotClass: "bg-green-500",
    animate: true,
  },
  idle: {
    label: "Idle",
    dotClass: "bg-muted-foreground",
    animate: false,
  },
  blocked: {
    label: "Blocked",
    dotClass: "bg-red-500",
    animate: false,
  },
};

/**
 * Renders a colored dot indicating agent status.
 * active  = green with pulse animation
 * idle    = gray static dot
 * blocked = red static dot
 *
 * Color is never the only signal — the aria-label and visible label
 * text provide the same information as color.
 */
export default function AgentStatusIndicator({
  status,
  className,
}: AgentStatusIndicatorProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.idle;

  return (
    <span
      className={cn("inline-flex items-center gap-1.5", className)}
      aria-label={`Status: ${config.label}`}
    >
      <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
        {config.animate && (
          <span
            className={cn(
              "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping",
              config.dotClass
            )}
          />
        )}
        <span
          className={cn(
            "relative inline-flex rounded-full h-2 w-2",
            config.dotClass
          )}
        />
      </span>
      <span className="text-xs text-muted-foreground">{config.label}</span>
    </span>
  );
}
