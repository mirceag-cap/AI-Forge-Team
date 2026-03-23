import { useState, useEffect } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { ParseError } from "@/lib/types";

const SESSION_KEY = "forge-parse-error-banner-dismissed";

/**
 * Global alert banner shown at the top of the content area when parse errors exist.
 * - Polls /api/errors every 5 seconds.
 * - Shows "N files failed to parse" with expandable detail list.
 * - Dismissible per session (sessionStorage).
 * - Uses role="alert" so screen readers announce it on appearance.
 *
 * NOTE: GET /api/errors is implemented in TICKET-009. The banner will simply
 * remain hidden (no errors returned) until that backend route is live.
 */
export default function ParseErrorBanner() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);

  const { data: errors } = usePolling<ParseError[]>({
    queryKey: "parse-errors",
    fetcher: api.errors,
    interval: 5000,
  });

  // If new errors arrive after dismissal, surface the banner again
  useEffect(() => {
    if (errors && errors.length > 0) {
      try {
        const wasDismissed = sessionStorage.getItem(SESSION_KEY) === "true";
        if (!wasDismissed) {
          setDismissed(false);
        }
      } catch {
        // sessionStorage unavailable — show banner
        setDismissed(false);
      }
    }
  }, [errors]);

  function handleDismiss() {
    setDismissed(true);
    try {
      sessionStorage.setItem(SESSION_KEY, "true");
    } catch {
      // sessionStorage unavailable — dismiss only for this render
    }
  }

  if (!errors || errors.length === 0 || dismissed) return null;

  const count = errors.length;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        "flex flex-col gap-1 bg-destructive/20 border border-destructive/40 text-destructive-foreground",
        "px-4 py-2 text-sm"
      )}
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
        <span className="font-medium flex-1">
          {count} {count === 1 ? "file" : "files"} failed to parse
        </span>
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-controls="parse-error-detail"
          className={cn(
            "flex items-center gap-1 rounded px-1.5 py-0.5 text-xs",
            "hover:bg-destructive/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )}
        >
          {expanded ? (
            <>
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
              <span>Hide details</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
              <span>Show details</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss parse error banner"
          className={cn(
            "rounded p-0.5",
            "hover:bg-destructive/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {expanded && (
        <ul
          id="parse-error-detail"
          className="mt-1 ml-6 flex flex-col gap-0.5 text-xs text-muted-foreground"
          aria-label="Parse error details"
        >
          {errors.map((err, idx) => (
            <li key={`${err.file_path}-${idx}`} className="font-mono">
              <span className="text-foreground">{err.file_path}</span>
              <span className="text-muted-foreground"> (detected {err.detected_at})</span>
              {" — "}
              <span>{err.error_message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
