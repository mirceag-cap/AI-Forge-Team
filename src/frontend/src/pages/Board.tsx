import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePolling } from "@/hooks/usePolling";
import { get } from "@/lib/api";
import { api } from "@/lib/api";
import type { Ticket, Agent, Message, ADR } from "@/lib/types";
import TicketCard from "@/components/TicketCard";
import TicketDrawer from "@/components/TicketDrawer";
import { cn } from "@/lib/utils";

// ─── Column configuration ────────────────────────────────────────────────────

type KanbanStatus = "backlog" | "sprint" | "in_progress" | "review" | "done";

interface ColumnDef {
  key: KanbanStatus;
  label: string;
  // Map ticket.status values to this column
  statuses: string[];
  collapsible?: boolean;
}

const COLUMNS: ColumnDef[] = [
  { key: "backlog", label: "Backlog", statuses: ["backlog"] },
  // "assigned" is included for API compatibility during any status naming transition
  { key: "sprint", label: "Sprint", statuses: ["sprint", "assigned"] },
  { key: "in_progress", label: "In Progress", statuses: ["in_progress"] },
  { key: "review", label: "Review", statuses: ["review"] },
  { key: "done", label: "Done", statuses: ["done"], collapsible: true },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildAgentMap(agents: Agent[]): Map<string, Agent> {
  return new Map(agents.map((a) => [a.id, a]));
}

function ticketsForColumn(tickets: Ticket[], col: ColumnDef): Ticket[] {
  return tickets.filter((t) => col.statuses.includes(t.status));
}

// ─── Column header ────────────────────────────────────────────────────────────

interface ColumnHeaderProps {
  label: string;
  count: number;
  collapsible?: boolean;
  collapsed?: boolean;
  onToggle?: () => void;
}

function ColumnHeader({ label, count, collapsible, collapsed, onToggle }: ColumnHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </h2>
      <div className="flex items-center gap-2">
        <span
          className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground"
          aria-label={`${count} tickets`}
        >
          {count}
        </span>
        {collapsible && onToggle && (
          <button
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? `Expand ${label} column` : `Collapse ${label} column`}
            className={cn(
              "rounded p-0.5 text-muted-foreground",
              "hover:text-foreground hover:bg-accent/50",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className={cn("h-3.5 w-3.5 transition-transform", collapsed ? "rotate-180" : "")}
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Kanban column ────────────────────────────────────────────────────────────

interface KanbanColumnProps {
  col: ColumnDef;
  tickets: Ticket[];
  agentMap: Map<string, Agent>;
  onCardClick: (id: string) => void;
}

function KanbanColumn({ col, tickets, agentMap, onCardClick }: KanbanColumnProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section
      aria-label={`${col.label} column, ${tickets.length} tickets`}
      className="flex flex-col min-w-[220px] max-w-xs w-full flex-1 rounded-lg border border-border bg-muted/20"
    >
      <ColumnHeader
        label={col.label}
        count={tickets.length}
        collapsible={col.collapsible}
        collapsed={collapsed}
        onToggle={col.collapsible ? () => setCollapsed((c) => !c) : undefined}
      />

      {!collapsed && (
        <ol
          role="list"
          aria-label={`${col.label} tickets`}
          className="flex flex-col gap-2 p-2 overflow-y-auto"
        >
          {tickets.length === 0 ? (
            <li className="py-4 text-center text-xs text-muted-foreground italic">
              No tickets
            </li>
          ) : (
            tickets.map((ticket) => {
              const agent = ticket.assigned_to
                ? agentMap.get(ticket.assigned_to)
                : undefined;
              return (
                <li key={ticket.id}>
                  <TicketCard
                    ticket={ticket}
                    agentModel={agent?.model}
                    onClick={onCardClick}
                  />
                </li>
              );
            })
          )}
        </ol>
      )}
    </section>
  );
}

// ─── Column skeleton (loading state) ─────────────────────────────────────────

function ColumnsSkeleton() {
  return (
    <div className="flex gap-3 flex-1 overflow-x-auto px-4 py-4 min-h-0" aria-busy="true" aria-label="Loading board columns">
      {COLUMNS.map((col) => (
        <div
          key={col.key}
          className="flex-1 min-w-[220px] rounded-lg border border-border bg-muted/20 h-64 animate-pulse"
        />
      ))}
    </div>
  );
}

// ─── Board page ───────────────────────────────────────────────────────────────

export default function Board() {
  const [searchParams, setSearchParams] = useSearchParams();
  // Support ?ticket=TICKET-NNN for direct-link deep linking from AgentCard
  const initialTicketId = searchParams.get("ticket");

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    initialTicketId
  );
  const [drawerOpen, setDrawerOpen] = useState(Boolean(initialTicketId));

  // Poll all tickets at 5s interval
  const {
    data: tickets,
    loading: ticketsLoading,
    error: ticketsError,
  } = usePolling<Ticket[]>({
    queryKey: "tickets",
    fetcher: api.tickets,
    interval: 5000,
  });

  // Poll agents to resolve model badges
  const { data: agents } = usePolling<Agent[]>({
    queryKey: "agents",
    fetcher: api.agents,
    interval: 5000,
  });

  // Fetch messages for selected ticket (loaded on demand, refreshes every 5s while open)
  // Uses get() with manual envelope unwrapping to match the { data, error } shape
  // returned by the backend — same contract as all other endpoints. // KB:fe-003
  const { data: drawerMessages } = usePolling<Message[]>({
    queryKey: ["ticket-messages", selectedTicketId ?? ""],
    fetcher: () =>
      selectedTicketId
        ? get<{ data: Message[]; error: string | null }>(
            `/api/messages/ticket/${selectedTicketId}`
          ).then((envelope) => envelope.data)
        : Promise.resolve([]),
    interval: 5000,
    options: { enabled: Boolean(selectedTicketId) },
  });

  // Fetch all ADRs to filter related ones for the selected ticket
  const { data: allAdrs } = usePolling<ADR[]>({
    queryKey: "adrs",
    fetcher: api.adrs,
    interval: 30000,
  });

  const agentMap = buildAgentMap(agents ?? []);

  // Find the selected ticket object
  const selectedTicket = tickets?.find((t) => t.id === selectedTicketId) ?? null;

  // Filter ADRs related to selected ticket (bidirectional: adr.ticket === id)
  const relatedAdrs = selectedTicketId
    ? (allAdrs ?? []).filter((adr) => adr.ticket === selectedTicketId)
    : [];

  const selectedAgent = selectedTicket?.assigned_to
    ? agentMap.get(selectedTicket.assigned_to)
    : undefined;

  function openDrawer(ticketId: string) {
    setSelectedTicketId(ticketId);
    setDrawerOpen(true);
    // Update URL so the link is shareable
    setSearchParams({ ticket: ticketId }, { replace: true });
  }

  function closeDrawer() {
    setDrawerOpen(false);
    // Clear the query param when closed
    setSearchParams({}, { replace: true });
  }

  const allTickets = tickets ?? [];

  return (
    <main className="flex flex-col h-full">
      {/* Page header — always visible even during loading */}
      <header className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h1 className="text-base font-semibold text-foreground">Board</h1>
        {!ticketsLoading && !ticketsError && (
          <p className="text-xs text-muted-foreground">
            {allTickets.length} ticket{allTickets.length !== 1 ? "s" : ""} &nbsp;·&nbsp;
            {allTickets.filter((t) => t.blocked).length} blocked
          </p>
        )}
      </header>

      {/* Error state */}
      {ticketsError && (
        <div role="alert" className="px-4 py-6 text-sm text-red-400">
          Failed to load board: {ticketsError.message}
        </div>
      )}

      {/* Loading skeleton — shown while tickets are loading */}
      {ticketsLoading && <ColumnsSkeleton />}

      {/* Kanban columns — horizontal scroll on narrow viewports */}
      {!ticketsLoading && !ticketsError && (
        <div
          className="flex gap-3 flex-1 overflow-x-auto px-4 py-4 min-h-0"
          role="region"
          aria-label="Kanban board"
        >
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.key}
              col={col}
              tickets={ticketsForColumn(allTickets, col)}
              agentMap={agentMap}
              onCardClick={openDrawer}
            />
          ))}
        </div>
      )}

      {/* Ticket detail drawer */}
      <TicketDrawer
        ticket={selectedTicket}
        messages={drawerMessages ?? []}
        adrs={relatedAdrs}
        agentModel={selectedAgent?.model}
        open={drawerOpen}
        onClose={closeDrawer}
      />
    </main>
  );
}
