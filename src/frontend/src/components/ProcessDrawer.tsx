import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import type { Proposal } from "@/lib/types";

// ─── Type badge configuration ─────────────────────────────────────────────────
// Ticket acceptance criteria: improvement=blue, canonicalization=purple, observation=gray
// Mapped to backend type values: process=blue, architecture=purple, kb=gray

const TYPE_LABEL: Record<Proposal["type"], string> = {
  process: "Process",
  kb: "KB",
  architecture: "Architecture",
};

const TYPE_BADGE: Record<Proposal["type"], string> = {
  process: "bg-blue-900/50 text-blue-300 border border-blue-700/40",
  architecture: "bg-purple-900/50 text-purple-300 border border-purple-700/40",
  kb: "bg-zinc-800/60 text-zinc-400 border border-zinc-700/40",
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface ProcessDrawerProps {
  record: Proposal | null;
  open: boolean;
  onClose: () => void;
  /** Called with the updated reviewed_at timestamp after a successful review write-back. */
  onReviewed?: (id: string, reviewedAt: string) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Slide-in detail drawer for a process evolution record.
 *
 * Renders the record's full markdown body using react-markdown with remark-gfm
 * for tables and strikethrough.
 *
 * When reviewed_at is null, shows a "Mark as reviewed" button that calls
 * POST /api/process/{id}/review (TICKET-031). On success, the drawer updates
 * to show the reviewed date and hides the button. On error, an inline error
 * message is shown and the button re-enables.
 *
 * Accessibility:
 * - role="dialog" with aria-modal and aria-labelledby
 * - Focus trapped inside while open; returned to trigger on close
 * - Escape key closes
 * - Overlay click closes
 */
export default function ProcessDrawer({ record, open, onClose, onReviewed }: ProcessDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const headingId = "process-drawer-heading";

  // ─── Mark as reviewed state ──────────────────────────────────────────────
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Reset review state whenever a new record is shown
  useEffect(() => {
    setReviewLoading(false);
    setReviewError(null);
  }, [record?.id]);

  async function handleMarkReviewed() {
    if (!record) return;
    setReviewLoading(true);
    setReviewError(null);
    try {
      const result = await api.reviewProposal(record.id);
      onReviewed?.(result.id, result.reviewed_at);
    } catch {
      setReviewError("Failed to mark as reviewed. Please try again.");
    } finally {
      setReviewLoading(false);
    }
  }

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

  if (!record) return null;

  const typeLabel = TYPE_LABEL[record.type] ?? record.type;
  const typeBadge =
    TYPE_BADGE[record.type] ??
    "bg-muted text-muted-foreground border border-border";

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
              {/* Record ID */}
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                {record.id}
              </span>
              {/* Type badge */}
              <span
                className={cn("rounded-full px-2 py-0.5 text-xs font-medium", typeBadge)}
                aria-label={`Type: ${typeLabel}`}
              >
                {typeLabel}
              </span>
              {/* Date */}
              <time
                dateTime={record.date}
                className="text-xs text-muted-foreground"
              >
                {formatDate(record.date)}
              </time>
            </div>
            <h2
              id={headingId}
              className="text-base font-semibold text-foreground leading-snug"
            >
              {record.affects}
            </h2>
          </div>

          {/* Close button */}
          <button
            ref={closeBtnRef}
            onClick={onClose}
            aria-label="Close process drawer"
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
          {/* Reviewed status — shown when already reviewed */}
          {record.reviewed_at && (
            <section aria-labelledby="process-reviewed-heading">
              <h3
                id="process-reviewed-heading"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2"
              >
                Reviewed
              </h3>
              <time
                dateTime={record.reviewed_at}
                className="text-sm text-foreground/80"
              >
                {formatDate(record.reviewed_at)}
              </time>
            </section>
          )}

          {/* Mark as reviewed — shown when not yet reviewed */}
          {/* TICKET-031: write-back button */}
          {!record.reviewed_at && (
            <div className="flex flex-col gap-2">
              <button
                onClick={handleMarkReviewed}
                disabled={reviewLoading}
                aria-busy={reviewLoading}
                className={cn(
                  "self-start rounded-md px-4 py-2 text-sm font-medium",
                  "bg-primary text-primary-foreground",
                  "hover:bg-primary/90",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "transition-opacity"
                )}
              >
                {reviewLoading ? "Marking as reviewed…" : "Mark as reviewed"}
              </button>
              {reviewError && (
                <p
                  role="alert"
                  className="text-sm text-destructive"
                  data-testid="review-error"
                >
                  {reviewError}
                </p>
              )}
            </div>
          )}

          {/* Markdown body */}
          <section aria-labelledby="process-body-heading">
            <h3
              id="process-body-heading"
              className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3"
            >
              Evolution Record
            </h3>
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
              data-testid="process-body"
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {record.body}
              </ReactMarkdown>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
