import { useState, useMemo } from "react";
import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { ADR } from "@/lib/types";
import ADRRow from "@/components/ADRRow";
import ADRDrawer from "@/components/ADRDrawer";
import { cn } from "@/lib/utils";

// ─── Status filter options ────────────────────────────────────────────────────

type StatusFilter = "all" | ADR["status"];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "accepted", label: "Accepted" },
  { value: "proposed", label: "Proposed" },
  { value: "superseded", label: "Superseded" },
  { value: "deprecated", label: "Deprecated" },
];

// ─── Mobile ADR card ──────────────────────────────────────────────────────────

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

interface ADRCardProps {
  adr: ADR;
  onClick: (adr: ADR) => void;
}

function ADRCard({ adr, onClick }: ADRCardProps) {
  const statusLabel = STATUS_LABEL[adr.status] ?? adr.status;
  const statusBadge =
    STATUS_BADGE[adr.status] ??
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
    <button
      className={cn(
        "w-full text-left rounded-lg border border-border bg-card p-4",
        "flex flex-col gap-2 transition-colors",
        "hover:bg-muted/30 active:bg-muted/50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      )}
      onClick={() => onClick(adr)}
      aria-label={`Open ADR ${adr.id}: ${adr.title}`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-mono text-xs text-muted-foreground">{adr.id}</span>
        <span
          className={cn("rounded-full px-2 py-0.5 text-xs font-medium", statusBadge)}
          aria-label={`Status: ${statusLabel}`}
        >
          {statusLabel}
        </span>
        <time
          dateTime={adr.date}
          className="ml-auto text-xs text-muted-foreground"
        >
          {formatDate(adr.date)}
        </time>
      </div>
      <p className="text-sm font-medium text-foreground leading-snug">{adr.title}</p>
    </button>
  );
}

// ─── ADRs page ────────────────────────────────────────────────────────────────

/**
 * /adrs page — searchable, filterable list of Architecture Decision Records.
 *
 * Desktop (md+): table layout with ID, title, date, and status columns.
 * Mobile (<md):  card list, one card per ADR.
 *
 * Polls /api/adrs every 5 seconds via usePolling.
 *
 * Clicking a row/card opens ADRDrawer with full markdown rendered content.
 * The drawer includes a link to the related ticket which navigates to
 * /board?ticket=<id> — opening the ticket drawer.
 */
export default function ADRs() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedAdr, setSelectedAdr] = useState<ADR | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data, loading, error } = usePolling<ADR[]>({
    queryKey: "adrs",
    fetcher: api.adrs,
    interval: 5000,
  });

  // Filtered list — derived from data, search, and status filter
  const filtered = useMemo(() => {
    const list = data ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((adr) => {
      const matchesSearch = !q || adr.title.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" || adr.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [data, search, statusFilter]);

  function openDrawer(adr: ADR) {
    setSelectedAdr(adr);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
  }

  return (
    <main className="p-4 md:p-6 flex flex-col gap-4 min-h-0">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-lg font-semibold">ADRs</h1>
        {data && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {filtered.length} of {data.length} record
            {data.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* Search and filter controls */}
      <div className="flex flex-col sm:flex-row gap-2">
        {/* Search input */}
        <div className="relative flex-1">
          <label htmlFor="adr-search" className="sr-only">
            Search ADRs by title
          </label>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
              clipRule="evenodd"
            />
          </svg>
          <input
            id="adr-search"
            type="search"
            placeholder="Search by title…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(
              "w-full rounded-md border border-border bg-card pl-9 pr-3 py-2 text-sm",
              "placeholder:text-muted-foreground text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          />
        </div>

        {/* Status filter dropdown */}
        <div>
          <label htmlFor="adr-status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="adr-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className={cn(
              "rounded-md border border-border bg-card px-3 py-2 text-sm",
              "text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "min-w-[160px]"
            )}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div
          className="flex items-center justify-center py-12 text-muted-foreground text-sm"
          role="status"
          aria-label="Loading ADRs"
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
          Failed to load ADRs: {error.message}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && filtered.length === 0 && (
        <div
          className="flex items-center justify-center py-12 text-muted-foreground text-sm"
          role="status"
        >
          {data && data.length > 0
            ? "No ADRs match your search or filter."
            : "No ADRs found."}
        </div>
      )}

      {/* Desktop table — hidden on small screens */}
      {!loading && !error && filtered.length > 0 && (
        <>
          <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm" aria-label="Architecture Decision Records">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground uppercase tracking-wide">
                  <th scope="col" className="px-4 py-3 font-medium">
                    ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Title
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((adr) => (
                  <ADRRow key={adr.id} adr={adr} onClick={openDrawer} />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list — shown on small screens */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label="Architecture Decision Records">
            {filtered.map((adr) => (
              <li key={adr.id}>
                <ADRCard adr={adr} onClick={openDrawer} />
              </li>
            ))}
          </ul>
        </>
      )}

      {/* ADR detail drawer */}
      <ADRDrawer adr={selectedAdr} open={drawerOpen} onClose={closeDrawer} />
    </main>
  );
}
