import { Link } from "react-router-dom";
import type { Agent } from "@/lib/types";
import ModelBadge from "./ModelBadge";
import AgentStatusIndicator from "./AgentStatusIndicator";

interface AgentRowProps {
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
 * Table row for a single agent in the desktop grid view.
 * Agent name links to /messages filtered by agent.
 * Current ticket links to /board with that ticket's drawer open.
 */
export default function AgentRow({ agent }: AgentRowProps) {
  return (
    <tr className="border-b border-border hover:bg-muted/30 transition-colors">
      {/* Name — links to /messages?agent=<id> */}
      <td className="px-4 py-3 whitespace-nowrap">
        <Link
          to={`/messages?agent=${encodeURIComponent(agent.id)}`}
          className="font-medium text-foreground hover:text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          {agent.name}
        </Link>
      </td>

      {/* Model badge */}
      <td className="px-4 py-3 whitespace-nowrap">
        <ModelBadge model={agent.model} />
      </td>

      {/* Status indicator */}
      <td className="px-4 py-3 whitespace-nowrap">
        <AgentStatusIndicator status={agent.status} />
      </td>

      {/* Current ticket — links to /board?ticket=<id> */}
      <td className="px-4 py-3 whitespace-nowrap text-sm">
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
      </td>

      {/* Last run */}
      <td className="px-4 py-3 whitespace-nowrap text-sm text-muted-foreground">
        <time dateTime={agent.last_run ?? undefined}>
          {formatTimestamp(agent.last_run)}
        </time>
      </td>

      {/* Inbox count */}
      <td className="px-4 py-3 whitespace-nowrap text-sm text-center">
        {agent.inbox_count > 0 ? (
          <span
            className="inline-flex items-center justify-center min-w-[1.5rem] h-6 rounded-full bg-primary/20 text-primary text-xs font-semibold px-1.5"
            aria-label={`${agent.inbox_count} inbox messages`}
          >
            {agent.inbox_count}
          </span>
        ) : (
          <span className="text-muted-foreground" aria-label="0 inbox messages">
            0
          </span>
        )}
      </td>
    </tr>
  );
}
