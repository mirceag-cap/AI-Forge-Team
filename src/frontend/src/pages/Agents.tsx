import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { Agent } from "@/lib/types";
import AgentRow from "@/components/AgentRow";
import AgentCard from "@/components/AgentCard";

/**
 * /agents page — information-dense view of all agents.
 *
 * Desktop (md+): table layout with columns for name, model, status,
 *   current ticket, last run, and inbox count.
 * Mobile (<md):  card layout, one card per agent.
 *
 * Polls /api/agents every 5 seconds via usePolling.
 */
export default function Agents() {
  const { data, loading, error } = usePolling<Agent[]>({
    queryKey: "agents",
    fetcher: api.agents,
    interval: 5000,
  });

  return (
    <main className="p-4 md:p-6 flex flex-col gap-4 min-h-0">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold">Agents</h1>
        {data && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {data.length} agent{data.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div
          className="flex items-center justify-center py-12 text-muted-foreground text-sm"
          role="status"
          aria-label="Loading agents"
        >
          <span>Loading&hellip;</span>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          Failed to load agents: {error.message}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && data && data.length === 0 && (
        <div
          className="flex items-center justify-center py-12 text-muted-foreground text-sm"
          role="status"
        >
          No agents found.
        </div>
      )}

      {/* Desktop table — hidden on small screens */}
      {!loading && !error && data && data.length > 0 && (
        <>
          <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm" aria-label="Agents">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground uppercase tracking-wide">
                  <th scope="col" className="px-4 py-3 font-medium">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Model
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Current ticket
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Last run
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-medium text-center"
                    aria-label="Inbox count"
                  >
                    Inbox
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((agent) => (
                  <AgentRow key={agent.id} agent={agent} />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list — shown on small screens */}
          <ul
            className="flex flex-col gap-3 md:hidden"
            aria-label="Agents"
          >
            {data.map((agent) => (
              <li key={agent.id}>
                <AgentCard agent={agent} />
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
