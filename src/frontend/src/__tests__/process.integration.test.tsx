/**
 * Process page integration tests — TICKET-015b
 *
 * These tests exercise the full Process page crossing component boundaries:
 *   - Process + usePolling + api.get: data flows from mock fetch through
 *     the API client and hook into the rendered process record list
 *   - Process + ProcessRow: desktop table renders ID, affects, date, and type
 *     badge for each record (all three types: process=blue, architecture=purple,
 *     kb=gray)
 *   - Process + ProcessCard (mobile): card list renders the same data on small
 *     screens — JSDOM renders both since media queries are not applied
 *   - Search filter: typing in the search box filters the visible list by affects
 *     description
 *   - Type filter dropdown: selecting a type filters the list to matching records
 *   - Record count: header shows "N of M record(s)" updated as filters change
 *   - Drawer open/close: clicking a row opens ProcessDrawer with full record data;
 *     close button and Escape key both close it
 *   - Markdown render: record body content is rendered inside the drawer via
 *     react-markdown
 *   - Polling at 5s interval: list reflects updated data after interval elapses
 *   - Empty state (no data): shows "No process records found."
 *   - Empty state (filtered): shows "No records match your search or filter."
 *   - Error state: renders an alert when /api/process returns a server error
 *   - Mark as reviewed (TICKET-031): button present when unreviewed, hidden when
 *     already reviewed, successful write-back updates UI, error state shown
 *
 * Fetch is stubbed at the global boundary via vi.stubGlobal("fetch", vi.fn()),
 * matching the convention established in agents-grid.integration.test.tsx,
 * board-kanban.integration.test.tsx, adrs.integration.test.tsx, and
 * messages.integration.test.tsx.
 *
 * Process.tsx calls GET /api/process via get() and unwraps the { data, error }
 * envelope manually. Mock returns the envelope shape so the real API client
 * path is exercised end-to-end.
 *
 * Note on desktop vs mobile layout: Process.tsx renders both a table (hidden
 * md:block) and a card list (md:hidden) when data is present. JSDOM does not
 * apply media queries, so both are rendered in the DOM simultaneously. ProcessRow
 * uses <tr role="button" aria-label="Open process record ..."> and ProcessCard
 * uses <button aria-label="Open process record ..."> — both share the same
 * accessible name. Tests that need a unique trigger use getAllByRole(...)[0]
 * (the table row comes first in DOM order).
 *
 * Note on drawer close assertions: ProcessDrawer stays in the DOM when closed
 * (translate-x-full via CSS). Tests verify close by checking the CSS transform
 * class on the dialog element.
 */
import { render, screen, waitFor, act, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Process from "../pages/Process";
import type { Proposal } from "../lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeWrapper(initialPath = "/process") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
      },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(MemoryRouter, { initialEntries: [initialPath] }, children)
    );
  };
}

/**
 * Stubs fetch to return the /api/process envelope.
 * All other URLs fall through to an empty-data response.
 * Optionally intercepts POST /api/process/{id}/review to simulate write-back.
 */
function setupProcessFetch(
  records: Proposal[],
  opts: {
    serverError?: boolean;
    reviewResponse?: { ok: boolean; body: object };
  } = {}
) {
  vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();

    // POST .../review — write-back endpoint
    if (url.includes("/review")) {
      if (opts.reviewResponse) {
        return Promise.resolve({
          ok: opts.reviewResponse.ok,
          status: opts.reviewResponse.ok ? 200 : 500,
          statusText: opts.reviewResponse.ok ? "OK" : "Internal Server Error",
          json: () => Promise.resolve(opts.reviewResponse!.body),
        } as Response);
      }
    }

    if (url.includes("/api/process")) {
      if (opts.serverError) {
        return Promise.resolve({
          ok: false,
          status: 500,
          statusText: "Internal Server Error",
          json: () => Promise.resolve({ error: "Internal Server Error" }),
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve({ data: records, error: null }),
      } as Response);
    }

    return Promise.resolve({
      ok: true,
      status: 200,
      statusText: "OK",
      json: () => Promise.resolve({ data: [], error: null }),
    } as Response);
  });
}

/**
 * Clicks the trigger for a given process record by getting all elements with
 * the matching aria-label and clicking the first one (the table row).
 * Both ProcessRow (<tr role="button">) and ProcessCard (<button>) share the
 * same accessible name; JSDOM renders both since media queries are not applied.
 */
async function clickRecordTrigger(id: string, affects: string) {
  const triggers = screen.getAllByRole("button", {
    name: `Open process record ${id}: ${affects}`,
  });
  await userEvent.click(triggers[0]);
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const recordProcess: Proposal = {
  id: "PROC-001",
  date: "2026-01-10",
  type: "process",
  affects: "How agents hand off work between each other",
  requires_human: false,
  reviewed_at: null,
  body: "## Context\n\nThis record describes the agent handoff process.\n\nAll handoffs must go through pm-ada.",
};

const recordArchitecture: Proposal = {
  id: "PROC-002",
  date: "2026-02-05",
  type: "architecture",
  affects: "Frontend component structure and naming conventions",
  requires_human: true,
  reviewed_at: "2026-02-10",
  body: "## Decision\n\nComponents follow a flat structure under /components.\n\n```ts\nimport Component from '@/components/Component';\n```",
};

const recordKb: Proposal = {
  id: "PROC-003",
  date: "2026-03-01",
  type: "kb",
  affects: "Knowledge base article review workflow",
  requires_human: false,
  reviewed_at: null,
  body: "## Summary\n\nKB articles are drafted by agents and promoted by evo-sage.",
};

const allRecords: Proposal[] = [recordProcess, recordArchitecture, recordKb];

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

// ---------------------------------------------------------------------------
// Loading state
// ---------------------------------------------------------------------------

describe("Process page — loading state", () => {
  it("shows a loading indicator while process record data is being fetched", () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));

    render(<Process />, { wrapper: makeWrapper() });

    expect(
      screen.getByRole("status", { name: "Loading process records" })
    ).toBeInTheDocument();
  });

  it("removes the loading indicator once process record data arrives", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.queryByRole("status", { name: "Loading process records" })
      ).not.toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

describe("Process page — error state", () => {
  it("shows an error alert when the process endpoint returns a server error", async () => {
    setupProcessFetch([], { serverError: true });

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Failed to load process records"
    );
  });
});

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

describe("Process page — empty state", () => {
  it("shows 'No process records found.' when the API returns an empty list", async () => {
    setupProcessFetch([]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("No process records found.")).toBeInTheDocument();
    });
  });

  it("shows 'No records match your search or filter.' when search yields no results", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getByLabelText("Search process records by description")
      ).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText(
      "Search process records by description"
    );
    await userEvent.type(searchInput, "xyznonexistent");

    await waitFor(() => {
      expect(
        screen.getByText("No records match your search or filter.")
      ).toBeInTheDocument();
    });
  });

  it("shows 'No records match your search or filter.' when the type filter matches nothing", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by type")).toBeInTheDocument();
    });

    const typeSelect = screen.getByLabelText("Filter by type");
    await userEvent.selectOptions(typeSelect, "kb");

    await waitFor(() => {
      expect(
        screen.getByText("No records match your search or filter.")
      ).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// List rendering
// ---------------------------------------------------------------------------

describe("Process page — list rendering", () => {
  it("renders each process record with its ID visible in the list", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByText("PROC-001").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("PROC-002").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("PROC-003").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders each process record's affects description in the list", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.getAllByText(recordArchitecture.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.getAllByText(recordKb.affects).length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the 'Process' type badge (blue) for a process-type record", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badges = screen.getAllByLabelText("Type: Process");
      expect(badges.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the 'Architecture' type badge (purple) for an architecture-type record", async () => {
    setupProcessFetch([recordArchitecture]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badges = screen.getAllByLabelText("Type: Architecture");
      expect(badges.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the 'KB' type badge (gray) for a kb-type record", async () => {
    setupProcessFetch([recordKb]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badges = screen.getAllByLabelText("Type: KB");
      expect(badges.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("shows the record count in the page header once data loads", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // All 3 records visible initially, no filter active: "3 of 3 records"
      expect(screen.getByText(/3 of 3 records/)).toBeInTheDocument();
    });
  });

  it("renders the desktop table with ID, Affects, Date, and Type column headers", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const table = screen.getByRole("table", {
        name: "Process Evolution Records",
      });
      expect(table).toBeInTheDocument();
      expect(within(table).getByText("ID")).toBeInTheDocument();
      expect(within(table).getByText("Affects")).toBeInTheDocument();
      expect(within(table).getByText("Date")).toBeInTheDocument();
      expect(within(table).getByText("Type")).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Search filter
// ---------------------------------------------------------------------------

describe("Process page — search filter", () => {
  it("filters the list to only matching records when search text is entered", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
    });

    const searchInput = screen.getByLabelText(
      "Search process records by description"
    );
    await userEvent.type(searchInput, "hand off work");

    await waitFor(() => {
      // Only the matching record should remain visible
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.queryByText(recordArchitecture.affects)
      ).not.toBeInTheDocument();
      expect(screen.queryByText(recordKb.affects)).not.toBeInTheDocument();
    });
  });

  it("updates the record count to reflect the filtered result set", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(/3 of 3 records/)).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText(
      "Search process records by description"
    );
    await userEvent.type(searchInput, "hand off work");

    await waitFor(() => {
      expect(screen.getByText(/1 of 3 records/)).toBeInTheDocument();
    });
  });

  it("restores the full list when the search input is cleared", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
    });

    const searchInput = screen.getByLabelText(
      "Search process records by description"
    );
    await userEvent.type(searchInput, "hand off work");

    await waitFor(() => {
      expect(
        screen.queryByText(recordArchitecture.affects)
      ).not.toBeInTheDocument();
    });

    await userEvent.clear(searchInput);

    await waitFor(() => {
      expect(
        screen.getAllByText(recordArchitecture.affects).length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("matches search case-insensitively against the affects description", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
    });

    const searchInput = screen.getByLabelText(
      "Search process records by description"
    );
    await userEvent.type(searchInput, "HOW AGENTS");

    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
    });
  });
});

// ---------------------------------------------------------------------------
// Type filter dropdown
// ---------------------------------------------------------------------------

describe("Process page — type filter dropdown", () => {
  it("shows only process-type records when the 'Process' filter is selected", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by type")).toBeInTheDocument();
    });

    const typeSelect = screen.getByLabelText("Filter by type");
    await userEvent.selectOptions(typeSelect, "process");

    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.queryByText(recordArchitecture.affects)
      ).not.toBeInTheDocument();
      expect(screen.queryByText(recordKb.affects)).not.toBeInTheDocument();
    });
  });

  it("shows only architecture-type records when the 'Architecture' filter is selected", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by type")).toBeInTheDocument();
    });

    const typeSelect = screen.getByLabelText("Filter by type");
    await userEvent.selectOptions(typeSelect, "architecture");

    await waitFor(() => {
      expect(
        screen.getAllByText(recordArchitecture.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.queryByText(recordProcess.affects)
      ).not.toBeInTheDocument();
      expect(screen.queryByText(recordKb.affects)).not.toBeInTheDocument();
    });
  });

  it("shows only kb-type records when the 'KB' filter is selected", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by type")).toBeInTheDocument();
    });

    const typeSelect = screen.getByLabelText("Filter by type");
    await userEvent.selectOptions(typeSelect, "kb");

    await waitFor(() => {
      expect(
        screen.getAllByText(recordKb.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.queryByText(recordProcess.affects)
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(recordArchitecture.affects)
      ).not.toBeInTheDocument();
    });
  });

  it("restores all records when 'All types' is selected after a type filter", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by type")).toBeInTheDocument();
    });

    const typeSelect = screen.getByLabelText("Filter by type");
    await userEvent.selectOptions(typeSelect, "process");

    await waitFor(() => {
      expect(
        screen.queryByText(recordArchitecture.affects)
      ).not.toBeInTheDocument();
    });

    await userEvent.selectOptions(typeSelect, "all");

    await waitFor(() => {
      expect(
        screen.getAllByText(recordArchitecture.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.getAllByText(recordKb.affects).length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("applies both search and type filter simultaneously", async () => {
    // Two process-type records, one architecture
    const secondProcess: Proposal = {
      id: "PROC-004",
      date: "2026-03-15",
      type: "process",
      affects: "Ticket escalation process for blocked agents",
      requires_human: false,
      reviewed_at: null,
      body: "Escalation rules documented here.",
    };
    setupProcessFetch([recordProcess, secondProcess, recordArchitecture]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by type")).toBeInTheDocument();
    });

    // Wait for data to load before applying filters
    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
    });

    // Filter to process only
    await userEvent.selectOptions(
      screen.getByLabelText("Filter by type"),
      "process"
    );
    // Then search within process records
    await userEvent.type(
      screen.getByLabelText("Search process records by description"),
      "hand off work"
    );

    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
      expect(
        screen.queryByText(secondProcess.affects)
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(recordArchitecture.affects)
      ).not.toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Drawer — open / close
// ---------------------------------------------------------------------------

describe("Process page — drawer open and close", () => {
  it("opens the process drawer when a record row is clicked in the desktop table", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getByRole("table", { name: "Process Evolution Records" })
      ).toBeInTheDocument();
    });

    // Both ProcessRow (<tr role="button">) and ProcessCard (<button>) have the
    // same aria-label. JSDOM renders both; click the first (the table row).
    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toHaveAttribute(
        "aria-labelledby",
        "process-drawer-heading"
      );
    });
  });

  it("shows the record affects description in the drawer heading when the drawer is open", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(within(dialog).getByText(recordProcess.affects)).toBeInTheDocument();
    });
  });

  it("closes the drawer when the close button is clicked", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    const closeButton = screen.getByRole("button", {
      name: "Close process drawer",
    });
    await userEvent.click(closeButton);

    // After closing, the drawer panel slides out via translate-x-full
    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(dialog.className).toContain("translate-x-full");
    });
  });

  it("closes the drawer when the Escape key is pressed", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    await userEvent.keyboard("{Escape}");

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(dialog.className).toContain("translate-x-full");
    });
  });
});

// ---------------------------------------------------------------------------
// Drawer — content
// ---------------------------------------------------------------------------

describe("Process page — drawer content", () => {
  it("renders the record ID in the drawer header", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(
        within(dialog).getAllByText(recordProcess.id).length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the type badge in the drawer header", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(
        within(dialog).getAllByLabelText("Type: Process").length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the record markdown body content inside the drawer", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      const processBody = document.querySelector("[data-testid='process-body']");
      expect(processBody).not.toBeNull();
      // react-markdown renders heading text from "## Context"
      expect(processBody).toHaveTextContent("Context");
    });
  });

  it("renders the reviewed date section when a record has been reviewed", async () => {
    // recordArchitecture has reviewed_at set
    setupProcessFetch([recordArchitecture]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordArchitecture.id}: ${recordArchitecture.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordArchitecture.id, recordArchitecture.affects);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(within(dialog).getByText("Reviewed")).toBeInTheDocument();
    });
  });

  it("does not render the reviewed date section when a record has not been reviewed", async () => {
    // recordProcess has reviewed_at: null
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    expect(screen.queryByText("Reviewed")).not.toBeInTheDocument();
  });

  it("renders the 'Evolution Record' section heading inside the drawer", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(within(dialog).getByText("Evolution Record")).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Type badge color classes — verified via aria-label
// ---------------------------------------------------------------------------

describe("Process page — all three type badges render correctly", () => {
  it("renders all three type badges when the list contains one record of each type", async () => {
    setupProcessFetch(allRecords);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Each type badge appears at least once (in table row and mobile card)
      expect(screen.getAllByLabelText("Type: Process").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByLabelText("Type: Architecture").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByLabelText("Type: KB").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the process-type badge with the blue color class", async () => {
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badge = screen.getAllByLabelText("Type: Process")[0];
      expect(badge.className).toContain("text-blue-300");
    });
  });

  it("renders the architecture-type badge with the purple color class", async () => {
    setupProcessFetch([recordArchitecture]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badge = screen.getAllByLabelText("Type: Architecture")[0];
      expect(badge.className).toContain("text-purple-300");
    });
  });

  it("renders the kb-type badge with the gray color class", async () => {
    setupProcessFetch([recordKb]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badge = screen.getAllByLabelText("Type: KB")[0];
      expect(badge.className).toContain("text-zinc-400");
    });
  });
});

// ---------------------------------------------------------------------------
// Polling at 5s interval
// ---------------------------------------------------------------------------

describe("Process page — polling", () => {
  it("re-fetches and updates the process record list after the 5-second polling interval elapses", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const newRecord: Proposal = {
      id: "PROC-099",
      date: "2026-03-22",
      type: "kb",
      affects: "New KB article on deployment checklist",
      requires_human: false,
      reviewed_at: null,
      body: "Deployment checklist must include smoke tests.",
    };

    let callCount = 0;
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/process")) {
        callCount++;
        const records = callCount === 1 ? [recordProcess] : [recordProcess, newRecord];
        return Promise.resolve({
          ok: true,
          status: 200,
          statusText: "OK",
          json: () => Promise.resolve({ data: records, error: null }),
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve({ data: [], error: null }),
      } as Response);
    });

    render(<Process />, { wrapper: makeWrapper() });

    // Wait for initial render with only recordProcess
    await waitFor(() => {
      expect(
        screen.getAllByText(recordProcess.affects).length
      ).toBeGreaterThanOrEqual(1);
    });
    expect(screen.queryByText(newRecord.affects)).not.toBeInTheDocument();

    // Advance timers by the 5s polling interval
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    // After polling, the new record should appear in the list
    await waitFor(() => {
      expect(
        screen.getAllByText(newRecord.affects).length
      ).toBeGreaterThanOrEqual(1);
    });

    vi.useRealTimers();
  });
});

// ---------------------------------------------------------------------------
// Mark as reviewed — TICKET-031
// ---------------------------------------------------------------------------

describe("Process page — Mark as reviewed write-back", () => {
  it("shows 'Mark as reviewed' button in the drawer when the record is not yet reviewed", async () => {
    // recordProcess has reviewed_at: null
    setupProcessFetch([recordProcess]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(
        within(dialog).getByRole("button", { name: /mark as reviewed/i })
      ).toBeInTheDocument();
    });
  });

  it("does not show 'Mark as reviewed' button when the record is already reviewed", async () => {
    // recordArchitecture has reviewed_at set
    setupProcessFetch([recordArchitecture]);

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordArchitecture.id}: ${recordArchitecture.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordArchitecture.id, recordArchitecture.affects);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("button", { name: /mark as reviewed/i })
    ).not.toBeInTheDocument();
  });

  it("updates the drawer to show the reviewed date and hides the button after successful write-back", async () => {
    setupProcessFetch([recordProcess], {
      reviewResponse: {
        ok: true,
        body: {
          data: { id: "PROC-001", reviewed_at: "2026-03-22T12:00:00" },
          error: null,
        },
      },
    });

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /mark as reviewed/i })
      ).toBeInTheDocument();
    });

    await userEvent.click(
      screen.getByRole("button", { name: /mark as reviewed/i })
    );

    // Button disappears and "Reviewed" section appears
    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(
        screen.queryByRole("button", { name: /mark as reviewed/i })
      ).not.toBeInTheDocument();
      expect(within(dialog).getByText("Reviewed")).toBeInTheDocument();
    });
  });

  it("shows an inline error and re-enables the button when the review endpoint returns an error", async () => {
    setupProcessFetch([recordProcess], {
      reviewResponse: {
        ok: false,
        body: { error: "Internal Server Error" },
      },
    });

    render(<Process />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open process record ${recordProcess.id}: ${recordProcess.affects}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickRecordTrigger(recordProcess.id, recordProcess.affects);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /mark as reviewed/i })
      ).toBeInTheDocument();
    });

    await userEvent.click(
      screen.getByRole("button", { name: /mark as reviewed/i })
    );

    await waitFor(() => {
      // Error message shown
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Failed to mark as reviewed"
      );
      // Button re-enabled
      expect(
        screen.getByRole("button", { name: /mark as reviewed/i })
      ).not.toBeDisabled();
    });
  });
});
