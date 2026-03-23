import { Link } from "react-router-dom";
import type { Agent } from "@/lib/types";
import ModelBadge from "./ModelBadge";
import AgentStatusIndicator from "./AgentStatusIndicator";

interface AgentCardProps {
  agent: Agent;
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Card layout for a single agent in the mobile/small-screen view.
 * Shown below the md breakpoint where the table layout is hidden.
 * Agent name links to /messages filtered by agent.
 * Current ticket links to /board with that ticket's drawer open.
 */
export default function AgentCard({ agent }: AgentCardProps) {
  return (
    <article
      className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3"
      aria-label={`Agent: ${agent.name}`}
    >
      {/* Header row: name + model badge */}
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/messages?agent=${encodeURIComponent(agent.id)}`}
          className="font-semibold text-foreground hover:text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded leading-tight"
        >
          {agent.name}
        </Link>
        <ModelBadge model={agent.model} />
      </div>

      {/* Status */}
      <div className="flex items-center gap-2">
        <AgentStatusIndicator status={agent.status} />
      </div>

      {/* Meta grid */}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground uppercase tracking-wide">
            Current ticket
          </dt>
          <dd className="mt-0.5">
            {agent.ticket ? (
              <Link
                to={`/board?ticket=${encodeURIComponent(agent.ticket)}`}
                className="text-primary hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded font-mono text-xs"
                aria-label={`Open ticket ${agent.ticket} on the board`}
              >
                {agent.ticket}
              </Link>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground uppercase tracking-wide">
            Inbox
          </dt>
          <dd className="mt-0.5">
            {agent.inbox_count > 0 ? (
              <span
                className="inline-flex items-center justify-center min-w-[1.5rem] h-5 rounded-full bg-primary/20 text-primary text-xs font-semibold px-1.5"
                aria-label={`${agent.inbox_count} inbox messages`}
              >
                {agent.inbox_count}
              </span>
            ) : (
              <span
                className="text-muted-foreground text-xs"
                aria-label="0 inbox messages"
              >
                0
              </span>
            )}
          </dd>
        </div>

        <div className="col-span-2">
          <dt className="text-xs text-muted-foreground uppercase tracking-wide">
            Last run
          </dt>
          <dd className="mt-0.5 text-muted-foreground text-xs">
            <time dateTime={agent.last_run ?? undefined}>
              {formatTimestamp(agent.last_run)}
            </time>
          </dd>
        </div>
      </dl>
    </article>
  );
}
