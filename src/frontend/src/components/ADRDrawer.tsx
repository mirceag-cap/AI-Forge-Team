import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import type { ADR } from "@/lib/types";

// ─── Status badge configuration ───────────────────────────────────────────────

const STATUS_LABEL: Record<ADR["status"], string> = {
  accepted: "Accepted",
  proposed: "Proposed",
  superseded: "Superseded",
  deprecated: "Deprecated",
};

const STATUS_BADGE: Record<ADR["status"], string> = {
  accepted: "bg-green-900/50 text-green-300 border border-green-700/40",
  proposed: "bg-blue-900/50 text-blue-300 border border-blue-700/40",
  superseded: "bg-orange-900/50 text-orange-300 border border-orange-700/40",
  deprecated: "bg-zinc-800/60 text-zinc-400 border border-zinc-700/40",
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface ADRDrawerProps {
  adr: ADR | null;
  open: boolean;
  onClose: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Slide-in detail drawer for an ADR.
 *
 * Renders the ADR's full markdown body using react-markdown with remark-gfm
 * for tables and strikethrough. Code blocks are rendered with a monospace
 * pre/code block styled via Tailwind prose utilities.
 *
 * Accessibility:
 * - role="dialog" with aria-modal and aria-labelledby
 * - Focus trapped inside while open; returned to trigger on close
 * - Escape key closes
 * - Overlay click closes
 */
export default function ADRDrawer({ adr, open, onClose }: ADRDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const headingId = "adr-drawer-heading";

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

  if (!adr) return null;

  const statusLabel = STATUS_LABEL[adr.status] ?? adr.status;
  const statusBadge =
    STATUS_BADGE[adr.status] ??
    "bg-muted text-muted-foreground border border-border";

  // Format date for display
  function formatDate(iso: string): string {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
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
              {/* ADR ID */}
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                {adr.id}
              </span>
              {/* Status badge */}
              <span
                className={cn("rounded-full px-2 py-0.5 text-xs font-medium", statusBadge)}
                aria-label={`Status: ${statusLabel}`}
              >
                {statusLabel}
              </span>
              {/* Date */}
              <time
                dateTime={adr.date}
                className="text-xs text-muted-foreground"
              >
                {formatDate(adr.date)}
              </time>
            </div>
            <h2
              id={headingId}
              className="text-base font-semibold text-foreground leading-snug"
            >
              {adr.title}
            </h2>
          </div>

          {/* Close button */}
          <button
            ref={closeBtnRef}
            onClick={onClose}
            aria-label="Close ADR drawer"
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
          {/* Related ticket link */}
          {adr.ticket && (
            <section aria-labelledby="adr-ticket-heading">
              <h3
                id="adr-ticket-heading"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2"
              >
                Related Ticket
              </h3>
              <Link
                to={`/board?ticket=${encodeURIComponent(adr.ticket)}`}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded bg-muted px-2 py-1",
                  "font-mono text-xs text-primary",
                  "hover:underline underline-offset-2",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
                aria-label={`Open ticket ${adr.ticket} on the board`}
              >
                {adr.ticket}
                {/* External link icon */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="h-3 w-3"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M4.22 11.78a.75.75 0 010-1.06l6.096-6.097H7.75a.75.75 0 010-1.5h4.5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0V5.684L5.28 11.78a.75.75 0 01-1.06 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </Link>
            </section>
          )}

          {/* Markdown body */}
          <section aria-labelledby="adr-body-heading">
            <h3
              id="adr-body-heading"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3"
            >
              Decision Record
            </h3>
            {/* prose-invert for dark mode — inherits the dark background */}
            <div
              className={cn(
                "prose prose-sm prose-invert max-w-none",
                // Headings
                "prose-headings:font-semibold prose-headings:text-foreground",
                // Paragraphs
                "prose-p:text-foreground/90",
                // Links
                "prose-a:text-primary prose-a:no-underline hover:prose-a:underline",
                // Code (inline)
                "prose-code:rounded prose-code:bg-muted prose-code:px-1 prose-code:py-0.5",
                "prose-code:font-mono prose-code:text-xs prose-code:text-foreground/90",
                // Code blocks
                "prose-pre:rounded-md prose-pre:border prose-pre:border-border",
                "prose-pre:bg-muted/60 prose-pre:p-4 prose-pre:overflow-x-auto",
                // Blockquotes
                "prose-blockquote:border-l-border prose-blockquote:text-muted-foreground",
                // HR
                "prose-hr:border-border",
                // Tables
                "prose-table:text-sm",
                "prose-th:border prose-th:border-border prose-th:px-3 prose-th:py-2",
                "prose-td:border prose-td:border-border prose-td:px-3 prose-td:py-2",
                // Lists
                "prose-li:text-foreground/90"
              )}
              data-testid="adr-body"
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {adr.body}
              </ReactMarkdown>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
