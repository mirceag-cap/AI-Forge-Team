import { Bot, ClipboardList, MessageSquare, Repeat2 } from "lucide-react";
import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { OverviewData } from "@/lib/types";
import OverviewCard from "@/components/OverviewCard";

/**
 * Overview page — the / (root) landing page.
 * Shows at-a-glance summary cards for Agents, Tickets, Messages, and Proposals.
 * Polls /api/overview every 5 seconds via usePolling.
 *
 * Cards are fully keyboard navigable and each navigates to the respective page.
 */
export default function Overview() {
  const { data, loading, error } = usePolling<OverviewData>({
    queryKey: "overview",
    fetcher: api.overview,
    interval: 5000,
  });

  return (
    <main className="p-4 md:p-6 flex flex-col gap-6 min-h-0">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold">Overview</h1>
        <p
          className="text-xs text-muted-foreground"
          aria-live="polite"
          aria-atomic="true"
        >
          {loading && !data ? "Loading\u2026" : "Live \u00b7 refreshes every 5s"}
        </p>
      </div>

      {/* Error state */}
      {error && !loading && (
        <div
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          Failed to load overview data: {error.message}
        </div>
      )}

      {/* Loading skeleton — only shown on first load (data not yet available) */}
      {loading && !data && (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
          aria-label="Loading overview cards"
          role="status"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-lg border border-border bg-card animate-pulse"
              aria-hidden="true"
            />
          ))}
        </div>
      )}

      {/* Cards grid — rendered once data is available */}
      {data && (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
          aria-label="Team status overview"
        >
          {/* Agents card */}
          <OverviewCard
            title="Agents"
            value={data.agents.total}
            valueLabel="total agents"
            Icon={Bot}
            href="/agents"
            subStats={[
              {
                label: "running",
                value: data.agents.running,
                colorClass: "text-green-400",
              },
              {
                label: "idle",
                value: data.agents.idle,
                colorClass: "text-muted-foreground",
              },
            ]}
          />

          {/* Tickets card */}
          <OverviewCard
            title="Tickets"
            value={
              data.tickets.per_status.backlog +
              data.tickets.per_status.sprint +
              data.tickets.per_status.in_progress +
              data.tickets.per_status.review +
              data.tickets.per_status.done
            }
            valueLabel="total tickets"
            Icon={ClipboardList}
            href="/board"
            alert={
              data.tickets.blocked > 0
                ? { count: data.tickets.blocked, label: "blocked" }
                : undefined
            }
            subStats={[
              {
                label: "backlog",
                value: data.tickets.per_status.backlog,
              },
              {
                label: "sprint",
                value: data.tickets.per_status.sprint,
              },
              {
                label: "in progress",
                value: data.tickets.per_status.in_progress,
                colorClass: "text-blue-400",
              },
              {
                label: "review",
                value: data.tickets.per_status.review,
                colorClass: "text-yellow-400",
              },
              {
                label: "done",
                value: data.tickets.per_status.done,
                colorClass: "text-green-400",
              },
            ]}
          />

          {/* Messages card */}
          <OverviewCard
            title="Messages"
            value={data.messages.unread}
            valueLabel="unread messages"
            Icon={MessageSquare}
            href="/messages"
            alert={
              data.messages.unread > 0
                ? { count: data.messages.unread, label: "unread" }
                : undefined
            }
          />

          {/* Proposals card */}
          <OverviewCard
            title="Proposals"
            value={data.proposals.pending_human}
            valueLabel="pending human approval"
            Icon={Repeat2}
            href="/process"
            alert={
              data.proposals.pending_human > 0
                ? {
                    count: data.proposals.pending_human,
                    label: "awaiting review",
                  }
                : undefined
            }
          />
        </div>
      )}
    </main>
  );
}
