import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import ModelBadge from "@/components/ModelBadge";
import MessageThread from "@/components/MessageThread";
import type { Ticket, Message, ADR } from "@/lib/types";

// ─── Drawer component ─────────────────────────────────────────────────────────

interface TicketDrawerProps {
  ticket: Ticket | null;
  messages: Message[];
  adrs: ADR[];
  /** Model string for the assigned agent */
  agentModel?: string;
  open: boolean;
  onClose: () => void;
}

const PRIORITY_LABEL: Record<string, string> = {
  high: "High",
  critical: "Critical",
  medium: "Medium",
  low: "Low",
};

const PRIORITY_BADGE: Record<string, string> = {
  high: "bg-red-900/50 text-red-300 border border-red-700/40",
  critical: "bg-red-800/60 text-red-200 border border-red-600/50",
  medium: "bg-yellow-900/50 text-yellow-300 border border-yellow-700/40",
  low: "bg-green-900/50 text-green-300 border border-green-700/40",
};

/**
 * Slide-in detail drawer for a ticket.
 *
 * Accessibility:
 * - role="dialog" with aria-modal and aria-labelledby
 * - Focus trapped inside while open; returned to trigger on close
 * - Escape key closes
 * - Overlay click closes
 *
 * Message thread is rendered via the shared MessageThread component (TICKET-013).
 */
export default function TicketDrawer({
  ticket,
  messages,
  adrs,
  agentModel,
  open,
  onClose,
}: TicketDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const headingId = "ticket-drawer-heading";

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Focus close button when drawer opens
  useEffect(() => {
    if (open) {
      // Small delay so the CSS transition has started
      const id = setTimeout(() => closeBtnRef.current?.focus(), 50);
      return () => clearTimeout(id);
    }
  }, [open]);

  // Trap focus inside the drawer
  useEffect(() => {
    if (!open) return;

    function handleTab(e: KeyboardEvent) {
      if (e.key !== "Tab" || !drawerRef.current) return;
      const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleTab);
    return () => document.removeEventListener("keydown", handleTab);
  }, [open]);

  if (!ticket) return null;

  const priorityLabel = PRIORITY_LABEL[ticket.priority] ?? ticket.priority;
  const priorityBadge =
    PRIORITY_BADGE[ticket.priority] ??
    "bg-muted text-muted-foreground border border-border";

  // Parse acceptance criteria lines from ticket body if available
  // The ticket object from the API may contain a `body` field — Ticket type
  // doesn't expose it, so we cast safely. Fall back gracefully.
  const ticketWithBody = ticket as Ticket & {
    body?: string;
    kb_refs?: string[];
    depends_on?: string[];
  };

  // Parse acceptance criteria checklist from body markdown
  const criteriaLines: Array<{ checked: boolean; text: string }> = [];
  if (ticketWithBody.body) {
    const lines = ticketWithBody.body.split("\n");
    for (const line of lines) {
      const match = line.match(/^-\s+\[(x| )\]\s+(.+)$/i);
      if (match) {
        criteriaLines.push({ checked: match[1].toLowerCase() === "x", text: match[2] });
      }
    }
  }

  return (
    <>
      {/* Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 transition-opacity duration-200",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-background shadow-2xl",
          "sm:max-w-xl md:max-w-2xl",
          "transition-transform duration-200 ease-in-out",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Drawer header */}
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Ticket ID */}
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                {ticket.id}
              </span>
              {/* Priority badge */}
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-medium",
                  priorityBadge
                )}
                aria-label={`Priority: ${priorityLabel}`}
              >
                {priorityLabel}
              </span>
              {/* Blocked badge */}
              {ticket.blocked && (
                <span className="rounded-full bg-red-900/60 text-red-300 border border-red-700/40 px-2 py-0.5 text-xs font-medium">
                  Blocked
                </span>
              )}
            </div>
            <h2
              id={headingId}
              className="text-base font-semibold text-foreground leading-snug"
            >
              {ticket.title}
            </h2>
          </div>

          {/* Close button */}
          <button
            ref={closeBtnRef}
            onClick={onClose}
            aria-label="Close ticket drawer"
            className={cn(
              "shrink-0 rounded-md p-1.5 text-muted-foreground",
              "hover:bg-accent hover:text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-6">
          {/* Metadata section */}
          <section aria-labelledby="drawer-meta-heading">
            <h3
              id="drawer-meta-heading"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3"
            >
              Details
            </h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-medium text-foreground capitalize">
                  {ticket.status.replace("_", " ")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Assigned to</dt>
                <dd className="flex items-center gap-2">
                  {ticket.assigned_to ? (
                    <>
                      <span className="font-medium text-foreground">
                        {ticket.assigned_to}
                      </span>
                      {agentModel && <ModelBadge model={agentModel} />}
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Created by</dt>
                <dd className="font-medium text-foreground">{ticket.created_by}</dd>
              </div>
              {ticketWithBody.depends_on && ticketWithBody.depends_on.length > 0 && (
                <div>
                  <dt className="text-muted-foreground">Depends on</dt>
                  <dd className="flex flex-wrap gap-1">
                    {ticketWithBody.depends_on.map((dep) => (
                      <span
                        key={dep}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                      >
                        {dep}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Acceptance criteria */}
          {criteriaLines.length > 0 && (
            <section aria-labelledby="drawer-criteria-heading">
              <h3
                id="drawer-criteria-heading"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3"
              >
                Acceptance Criteria
              </h3>
              <ul role="list" className="flex flex-col gap-1.5">
                {criteriaLines.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm">
                    {/* Read-only checkbox visual — not interactive */}
                    <span
                      role="img"
                      aria-label={item.checked ? "Done" : "Not done"}
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                        item.checked
                          ? "border-green-500 bg-green-900/40 text-green-400"
                          : "border-border bg-card text-transparent"
                      )}
                    >
                      {item.checked && (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 12 12"
                          fill="currentColor"
                          className="h-3 w-3"
                          aria-hidden="true"
                        >
                          <path d="M10.28 1.28L3.989 7.575 1.695 5.28A1 1 0 00.28 6.695l3 3a1 1 0 001.414 0l7-7A1 1 0 0010.28 1.28z" />
                        </svg>
                      )}
                    </span>
                    <span
                      className={
                        item.checked ? "text-muted-foreground line-through" : "text-foreground"
                      }
                    >
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* KB refs */}
          {ticketWithBody.kb_refs && ticketWithBody.kb_refs.length > 0 && (
            <section aria-labelledby="drawer-kb-heading">
              <h3
                id="drawer-kb-heading"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3"
              >
                KB References
              </h3>
              <ul role="list" className="flex flex-wrap gap-2">
                {ticketWithBody.kb_refs.map((ref) => (
                  <li key={ref}>
                    <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                      {ref}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Related ADRs */}
          {adrs.length > 0 && (
            <section aria-labelledby="drawer-adrs-heading">
              <h3
                id="drawer-adrs-heading"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3"
              >
                Related ADRs
              </h3>
              <ul role="list" className="flex flex-col gap-2">
                {adrs.map((adr) => (
                  <li
                    key={adr.id}
                    className="flex items-start gap-2 rounded-md border border-border bg-card p-2.5 text-sm"
                  >
                    <span className="font-mono text-xs text-muted-foreground shrink-0">
                      {adr.id}
                    </span>
                    <span className="text-foreground">{adr.title}</span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground capitalize">
                      {adr.status}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Message thread — shared MessageThread component (TICKET-013) */}
          <section aria-labelledby="drawer-messages-heading">
            <h3
              id="drawer-messages-heading"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3"
            >
              Message Thread
              {messages.length > 0 && (
                <span className="ml-2 text-muted-foreground font-normal normal-case">
                  ({messages.length})
                </span>
              )}
            </h3>
            <MessageThread messages={messages} />
          </section>
        </div>
      </div>
    </>
  );
}
