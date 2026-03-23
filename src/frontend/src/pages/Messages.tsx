import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import MessageRow from "@/components/MessageRow";
import type { MessageGroup, Message } from "@/lib/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isUnread(message: Message): boolean {
  return (
    message.requires_response &&
    (message.type === "question" || message.type === "blocker")
  );
}

// ─── Thread panel ─────────────────────────────────────────────────────────────

interface ThreadPanelProps {
  ticketId: string;
  onClose: () => void;
}

/**
 * Slide-in panel showing all messages for a single ticket thread.
 * Fetches GET /api/messages/ticket/{id} via usePolling at 5s.
 */
function ThreadPanel({ ticketId, onClose }: ThreadPanelProps) {
  // Stable fetcher reference keyed by ticketId so usePolling restarts on change
  const fetcher = () => api.ticketMessages(ticketId);

  const { data, loading, error } = usePolling<Message[]>({
    queryKey: `thread-${ticketId}`,
    fetcher,
    interval: 5000,
  });

  return (
    <aside
      className={cn(
        "flex flex-col w-full md:w-96 shrink-0 border-l border-border",
        "bg-background h-full overflow-hidden"
      )}
      aria-label={`Thread for ticket ${ticketId}`}
    >
      {/* Panel header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <h2 className="text-sm font-semibold">
          Thread&nbsp;
          <span className="font-mono text-primary">{ticketId}</span>
        </h2>
        <button
          onClick={onClose}
          className={cn(
            "rounded p-1 text-muted-foreground hover:text-foreground hover:bg-accent/40 transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )}
          aria-label="Close thread panel"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
          </svg>
        </button>
      </div>

      {/* Panel body */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* Loading state */}
        {loading && (
          <div
            className="flex items-center justify-center py-8 text-muted-foreground text-sm"
            role="status"
            aria-label="Loading thread"
          >
            <span>Loading&hellip;</span>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            Failed to load thread: {error.message}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && data && data.length === 0 && (
          <div
            className="flex items-center justify-center py-8 text-muted-foreground text-sm"
            role="status"
          >
            No messages for this ticket.
          </div>
        )}

        {/* Message list — showTicketLink=false since ticket is already in header */}
        {!loading && !error && data && data.length > 0 && (
          <ol role="list" className="flex flex-col gap-2">
            {data.map((msg) => (
              <li key={msg.id}>
                <MessageRow
                  message={msg}
                  showTicketLink={false}
                  unread={isUnread(msg)}
                />
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}

// ─── Inbox message row (with ticket button) ───────────────────────────────────

interface InboxMessageRowProps {
  message: Message;
  agentModel: string;
  activeTicketId: string | null;
  onTicketClick: (ticketId: string) => void;
}

/**
 * Wraps MessageRow for inbox use, replacing the ticket link with a button that
 * opens the thread panel. MessageRow's showTicketLink=false so we control it here.
 */
function InboxMessageRow({
  message,
  agentModel,
  activeTicketId,
  onTicketClick,
}: InboxMessageRowProps) {
  const unread = isUnread(message);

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
      {/* Row 1: sender, model, ticket button, type, needs-reply */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-medium text-foreground">{message.from_agent}</span>

        {/* Model badge */}
        <span
          className={cn(
            "inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium",
            agentModel === "opus"
              ? "bg-purple-900/60 text-purple-200 border border-purple-700/50"
              : agentModel === "sonnet"
              ? "bg-blue-900/60 text-blue-200 border border-blue-700/50"
              : agentModel === "haiku"
              ? "bg-green-900/60 text-green-200 border border-green-700/50"
              : "bg-muted text-muted-foreground border border-border"
          )}
        >
          {agentModel}
        </span>

        <span className="text-muted-foreground text-xs">
          &rarr; {message.to_agent}
        </span>

        {/* Ticket ID button — opens thread panel */}
        <button
          onClick={() => onTicketClick(message.ticket_id)}
          className={cn(
            "rounded font-mono text-xs text-primary hover:underline underline-offset-2",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            activeTicketId === message.ticket_id && "underline"
          )}
          aria-label={`Open thread for ticket ${message.ticket_id}`}
          aria-pressed={activeTicketId === message.ticket_id}
        >
          {message.ticket_id}
        </button>

        {/* Type badge */}
        <span
          className={cn(
            "ml-auto inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium border",
            message.type === "blocker"
              ? "bg-red-900/60 text-red-200 border-red-700/50"
              : message.type === "question"
              ? "bg-yellow-900/60 text-yellow-200 border-yellow-700/50"
              : message.type === "handoff"
              ? "bg-blue-900/60 text-blue-200 border-blue-700/50"
              : "bg-muted text-muted-foreground border-border"
          )}
        >
          {message.type}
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
      <time dateTime={message.timestamp} className="text-xs text-muted-foreground/60">
        {new Date(message.timestamp).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </time>
    </article>
  );
}

// ─── Agent section (collapsible) ─────────────────────────────────────────────

interface AgentSectionProps {
  group: MessageGroup;
  defaultExpanded?: boolean;
  activeTicketId: string | null;
  onTicketClick: (ticketId: string) => void;
}

function AgentSection({
  group,
  defaultExpanded = true,
  activeTicketId,
  onTicketClick,
}: AgentSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const unreadCount = group.messages.filter(isUnread).length;
  const sectionId = `agent-section-${group.agent_id}`;
  const headingId = `agent-heading-${group.agent_id}`;

  return (
    <section aria-labelledby={headingId}>
      {/* Section header — clickable to collapse */}
      <button
        id={headingId}
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls={sectionId}
        className={cn(
          "w-full flex items-center gap-2 px-3 py-2 rounded-md text-left",
          "hover:bg-accent/40 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        {/* Chevron */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
            expanded ? "" : "-rotate-90"
          )}
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>

        {/* Agent name */}
        <span className="font-semibold text-sm text-foreground">
          {group.agent_name}
        </span>

        {/* Model badge */}
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
            group.model === "opus"
              ? "bg-purple-900/60 text-purple-200 border border-purple-700/50"
              : group.model === "sonnet"
              ? "bg-blue-900/60 text-blue-200 border border-blue-700/50"
              : group.model === "haiku"
              ? "bg-green-900/60 text-green-200 border border-green-700/50"
              : "bg-muted text-muted-foreground border border-border"
          )}
          aria-label={`Model: ${group.model}`}
        >
          {group.model}
        </span>

        {/* Message count */}
        <span
          className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground"
          aria-label={`${group.messages.length} messages`}
        >
          {group.messages.length}
        </span>

        {/* Unread count badge */}
        {unreadCount > 0 && (
          <span
            className="rounded-full bg-yellow-900/60 text-yellow-200 border border-yellow-700/40 px-1.5 py-0.5 text-xs font-medium"
            aria-label={`${unreadCount} need${unreadCount !== 1 ? "" : "s"} reply`}
          >
            {unreadCount} need{unreadCount !== 1 ? "" : "s"} reply
          </span>
        )}
      </button>

      {/* Message list */}
      {expanded && (
        <ol
          id={sectionId}
          role="list"
          aria-label={`Messages from ${group.agent_name}`}
          className="flex flex-col gap-2 px-3 pt-1 pb-3"
        >
          {group.messages.map((msg) => (
            <li key={msg.id}>
              <InboxMessageRow
                message={msg}
                agentModel={group.model}
                activeTicketId={activeTicketId}
                onTicketClick={onTicketClick}
              />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

// ─── Messages page ────────────────────────────────────────────────────────────

/**
 * /messages page — inbox-style grouped by agent, with ticket thread panel.
 *
 * - Polls /api/messages every 5 seconds.
 * - Supports ?agent=<id> URL param to filter to a single agent.
 * - Agent sections are collapsible.
 * - Clicking a ticket ID opens a thread panel (GET /api/messages/ticket/{id},
 *   polled at 5s). Clicking the same ticket ID again closes the panel.
 * - Unread highlighting: messages where requires_response=true and type is
 *   question or blocker get a yellow left-border accent.
 */
export default function Messages() {
  const [searchParams] = useSearchParams();
  const agentFilter = searchParams.get("agent");

  // Active thread — ticket ID of the currently open thread panel, or null
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);

  const { data, loading, error } = usePolling<MessageGroup[]>({
    queryKey: "messages",
    fetcher: api.messages,
    interval: 5000,
  });

  // Filter groups if ?agent= param is present; hide empty groups always
  const visibleGroups = (data ?? []).filter((group) => {
    if (group.messages.length === 0) return false;
    if (agentFilter && group.agent_id !== agentFilter) return false;
    return true;
  });

  const totalMessages = visibleGroups.reduce(
    (sum, g) => sum + g.messages.length,
    0
  );
  const totalUnread = visibleGroups.reduce(
    (sum, g) => sum + g.messages.filter(isUnread).length,
    0
  );

  function handleTicketClick(ticketId: string) {
    // Toggle: clicking the active ticket closes the panel
    setActiveTicketId((current) => (current === ticketId ? null : ticketId));
  }

  return (
    <main className="flex h-full min-h-0 overflow-hidden">
      {/* ── Inbox column ── */}
      <div className="flex-1 flex flex-col gap-4 p-4 md:p-6 overflow-y-auto min-w-0">
        {/* Page header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold">Messages</h1>
            {/* Active agent filter indicator */}
            {agentFilter && (
              <span className="rounded-full bg-primary/20 text-primary text-xs font-medium px-2 py-0.5">
                {agentFilter}
              </span>
            )}
          </div>

          {data && (
            <p
              className="text-sm text-muted-foreground"
              aria-live="polite"
              aria-atomic="true"
            >
              {totalMessages} message{totalMessages !== 1 ? "s" : ""}
              {totalUnread > 0 && (
                <span className="ml-2 text-yellow-400">
                  &middot; {totalUnread} need{totalUnread !== 1 ? "" : "s"} reply
                </span>
              )}
            </p>
          )}
        </div>

        {/* Loading state */}
        {loading && (
          <div
            className="flex items-center justify-center py-12 text-muted-foreground text-sm"
            role="status"
            aria-label="Loading messages"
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
            Failed to load messages: {error.message}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && data && visibleGroups.length === 0 && (
          <div
            className="flex items-center justify-center py-12 text-muted-foreground text-sm"
            role="status"
          >
            {agentFilter
              ? `No messages from ${agentFilter}.`
              : "No messages yet."}
          </div>
        )}

        {/* Agent sections */}
        {!loading && !error && visibleGroups.length > 0 && (
          <div className="flex flex-col gap-3">
            {visibleGroups.map((group) => (
              <div
                key={group.agent_id}
                className="rounded-lg border border-border bg-muted/10"
              >
                <AgentSection
                  group={group}
                  defaultExpanded
                  activeTicketId={activeTicketId}
                  onTicketClick={handleTicketClick}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Thread panel (conditional) ── */}
      {activeTicketId && (
        <ThreadPanel
          ticketId={activeTicketId}
          onClose={() => setActiveTicketId(null)}
        />
      )}
    </main>
  );
}
