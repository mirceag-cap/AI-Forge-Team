import { useState, useMemo } from "react";
import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { Proposal } from "@/lib/types";
import ProcessRow from "@/components/ProcessRow";
import ProcessDrawer from "@/components/ProcessDrawer";
import { cn } from "@/lib/utils";

// ─── Type filter options ───────────────────────────────────────────────────────

type TypeFilter = "all" | Proposal["type"];
type BoolFilter = "all" | "true" | "false";

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "process", label: "Process" },
  { value: "architecture", label: "Architecture" },
  { value: "kb", label: "KB" },
];

const REQUIRES_HUMAN_OPTIONS: { value: BoolFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "true", label: "Needs human" },
  { value: "false", label: "No human needed" },
];

const REVIEWED_OPTIONS: { value: BoolFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "true", label: "Reviewed" },
  { value: "false", label: "Not reviewed" },
];

// ─── Type badge configuration (for mobile card) ───────────────────────────────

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

// ─── Mobile process card ──────────────────────────────────────────────────────

interface ProcessCardProps {
  record: Proposal;
  onClick: (record: Proposal) => void;
}

function ProcessCard({ record, onClick }: ProcessCardProps) {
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
    <button
      className={cn(
        "w-full text-left rounded-lg border border-border bg-card p-4",
        "flex flex-col gap-2 transition-colors",
        "hover:bg-muted/30 active:bg-muted/50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      )}
      onClick={() => onClick(record)}
      aria-label={`Open process record ${record.id}: ${record.affects}`}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <span className="font-mono text-xs text-muted-foreground">{record.id}</span>
        <span
          className={cn("rounded-full px-2 py-0.5 text-xs font-medium", typeBadge)}
          aria-label={`Type: ${typeLabel}`}
        >
          {typeLabel}
        </span>
        <time
          dateTime={record.date}
          className="ml-auto text-xs text-muted-foreground"
        >
          {formatDate(record.date)}
        </time>
      </div>
      <p className="text-sm font-medium text-foreground leading-snug">{record.affects}</p>
    </button>
  );
}

// ─── Process page ─────────────────────────────────────────────────────────────

/**
 * /process page — searchable, filterable list of process evolution records.
 *
 * Desktop (md+): table layout with ID, affects, date, and type columns.
 * Mobile (<md):  card list, one card per record.
 *
 * Polls /api/process every 5 seconds via usePolling.
 *
 * Server-side filters: ?requires_human= and ?reviewed= are passed as query
 * params to the backend. The queryKey array includes both filter values so
 * react-query re-fetches automatically when they change.
 *
 * Clicking a row/card opens ProcessDrawer with full markdown rendered content.
 *
 * TICKET-031: "Mark as reviewed" write-back — when the drawer's onReviewed
 * callback fires, we update the selected record in local state so the drawer
 * reflects the new reviewed_at without waiting for the next poll cycle.
 */
export default function Process() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [requiresHuman, setRequiresHuman] = useState<BoolFilter>("all");
  const [reviewed, setReviewed] = useState<BoolFilter>("all");
  const [selectedRecord, setSelectedRecord] = useState<Proposal | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Build the params object for api.process() — only include a key when the
  // filter is not "all", so the backend only receives explicit filter values.
  const processParams = useMemo(() => {
    const params: { requires_human?: boolean; reviewed?: boolean } = {};
    if (requiresHuman !== "all") params.requires_human = requiresHuman === "true";
    if (reviewed !== "all") params.reviewed = reviewed === "true";
    return params;
  }, [requiresHuman, reviewed]);

  const { data, loading, error } = usePolling<Proposal[]>({
    // Include filter values in queryKey so react-query re-fetches on change
    queryKey: ["process", requiresHuman, reviewed],
    fetcher: () => api.process(processParams),
    interval: 5000,
  });

  // Filtered list — client-side search + type filter applied on top of server results
  const filtered = useMemo(() => {
    const list = data ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((record) => {
      const matchesSearch = !q || record.affects.toLowerCase().includes(q);
      const matchesType = typeFilter === "all" || record.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [data, search, typeFilter]);

  function openDrawer(record: Proposal) {
    setSelectedRecord(record);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
  }

  /**
   * Called by ProcessDrawer after a successful POST /api/process/{id}/review.
   * Updates the selected record's reviewed_at in local state immediately so
   * the drawer shows the reviewed date without waiting for the next poll.
   */
  function handleReviewed(id: string, reviewedAt: string) {
    setSelectedRecord((prev) =>
      prev && prev.id === id ? { ...prev, reviewed_at: reviewedAt } : prev
    );
  }

  return (
    <main className="p-4 md:p-6 flex flex-col gap-4 min-h-0">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-lg font-semibold">Process</h1>
        {data && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {filtered.length} of {data.length} record
            {data.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* Search and filter controls */}
      <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
        {/* Search input */}
        <div className="relative flex-1 min-w-[200px]">
          <label htmlFor="process-search" className="sr-only">
            Search process records by description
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
            id="process-search"
            type="search"
            placeholder="Search by description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(
              "w-full rounded-md border border-border bg-card pl-9 pr-3 py-2 text-sm",
              "placeholder:text-muted-foreground text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            )}
          />
        </div>

        {/* Type filter dropdown */}
        <div>
          <label htmlFor="process-type-filter" className="sr-only">
            Filter by type
          </label>
          <select
            id="process-type-filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
            className={cn(
              "rounded-md border border-border bg-card px-3 py-2 text-sm",
              "text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "min-w-[160px]"
            )}
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Requires human filter dropdown */}
        <div>
          <label htmlFor="process-requires-human-filter" className="sr-only">
            Filter by human review requirement
          </label>
          <select
            id="process-requires-human-filter"
            value={requiresHuman}
            onChange={(e) => setRequiresHuman(e.target.value as BoolFilter)}
            className={cn(
              "rounded-md border border-border bg-card px-3 py-2 text-sm",
              "text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "min-w-[160px]"
            )}
          >
            {REQUIRES_HUMAN_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Reviewed filter dropdown */}
        <div>
          <label htmlFor="process-reviewed-filter" className="sr-only">
            Filter by reviewed status
          </label>
          <select
            id="process-reviewed-filter"
            value={reviewed}
            onChange={(e) => setReviewed(e.target.value as BoolFilter)}
            className={cn(
              "rounded-md border border-border bg-card px-3 py-2 text-sm",
              "text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "min-w-[160px]"
            )}
          >
            {REVIEWED_OPTIONS.map((opt) => (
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
          aria-label="Loading process records"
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
          Failed to load process records: {error.message}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && filtered.length === 0 && (
        <div
          className="flex items-center justify-center py-12 text-muted-foreground text-sm"
          role="status"
        >
          {data && data.length > 0
            ? "No records match your search or filter."
            : "No process records found."}
        </div>
      )}

      {/* Desktop table — hidden on small screens */}
      {!loading && !error && filtered.length > 0 && (
        <>
          <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm" aria-label="Process Evolution Records">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground uppercase tracking-wide">
                  <th scope="col" className="px-4 py-3 font-medium">
                    ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Affects
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Type
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((record) => (
                  <ProcessRow key={record.id} record={record} onClick={openDrawer} />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list — shown on small screens */}
          <ul className="flex flex-col gap-3 md:hidden" aria-label="Process Evolution Records">
            {filtered.map((record) => (
              <li key={record.id}>
                <ProcessCard record={record} onClick={openDrawer} />
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Process record detail drawer */}
      <ProcessDrawer
        record={selectedRecord}
        open={drawerOpen}
        onClose={closeDrawer}
        onReviewed={handleReviewed}
      />
    </main>
  );
}
