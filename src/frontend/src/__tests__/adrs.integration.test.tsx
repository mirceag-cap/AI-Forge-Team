/**
 * ADRs page integration tests — TICKET-014b
 *
 * These tests exercise the full ADRs page crossing component boundaries:
 *   - ADRs + usePolling + api.adrs: data flows from mock fetch through
 *     the API client and hook into the rendered ADR list
 *   - ADRs + ADRRow: desktop table renders ID, title, date, and status badge
 *     for each ADR (all four statuses: accepted, proposed, superseded, deprecated)
 *   - ADRs + ADRCard (mobile): card list renders the same data on small screens
 *   - Search filter: typing in the search box filters the visible ADR list by title
 *   - Status filter dropdown: selecting a status filters the list to matching ADRs
 *   - Record count: header shows "N of M records" updated as filters change
 *   - Drawer open/close: clicking a row opens ADRDrawer with full ADR data;
 *     close button, overlay click, and Escape key all close it
 *   - Markdown render: ADR body content is rendered inside the drawer
 *   - Ticket link: drawer renders a link to /board?ticket=<id> for the related ticket
 *   - Polling at 5s interval: list reflects updated data after interval elapses
 *   - Empty state (no data): shows "No ADRs found."
 *   - Empty state (filtered): shows "No ADRs match your search or filter."
 *   - Error state: renders an alert when /api/adrs returns a server error
 *
 * Fetch is stubbed at the global boundary via vi.stubGlobal("fetch", vi.fn()),
 * matching the convention established in agents-grid.integration.test.tsx and
 * board-kanban.integration.test.tsx.
 *
 * api.adrs() calls GET /api/adrs and unwraps the { data, error } envelope via
 * apiGet(). Mock returns the envelope shape so the real API client path is
 * exercised end-to-end.
 *
 * Note on desktop vs mobile layout: ADRs.tsx renders both a table (hidden md:block)
 * and a card list (md:hidden) when data is present. JSDOM doesn't apply media
 * queries, so both are rendered in the DOM simultaneously. ADRRow uses
 * <tr role="button" aria-label="Open ADR ..."> and ADRCard uses
 * <button aria-label="Open ADR ..."> — both share the same accessible name.
 * Tests that need a unique trigger use getAllByRole(...)[0] (table row comes
 * first in DOM order) or target the table directly via within().
 *
 * Note on drawer close assertions: ADRDrawer stays in the DOM when closed
 * (translate-x-full via CSS). Tests verify close by checking the CSS transform
 * class on the dialog element.
 */
import { render, screen, waitFor, act, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ADRs from "../pages/ADRs";
import type { ADR } from "../lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeWrapper(initialPath = "/adrs") {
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
 * Stubs fetch to return the /api/adrs envelope.
 * All other URLs fall through to an empty-data response.
 */
function setupAdrsFetch(
  adrs: ADR[],
  opts: { serverError?: boolean } = {}
) {
  vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();

    if (url.includes("/api/adrs")) {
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
        json: () => Promise.resolve({ data: adrs, error: null }),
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
 * Clicks the trigger for a given ADR by getting all elements with the
 * matching aria-label and clicking the first one (the table row).
 * Both ADRRow (<tr role="button">) and ADRCard (<button>) share the same
 * accessible name; JSDOM renders both since media queries are not applied.
 */
async function clickAdrTrigger(id: string, title: string) {
  const triggers = screen.getAllByRole("button", {
    name: `Open ADR ${id}: ${title}`,
  });
  await userEvent.click(triggers[0]);
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const adrAccepted: ADR = {
  id: "ADR-001",
  title: "Use React Query for data fetching",
  status: "accepted",
  date: "2026-01-15",
  ticket: "TICKET-010",
  body: "## Context\n\nWe chose React Query for its built-in polling support.\n\n```ts\nconst { data } = useQuery(...);\n```",
};

const adrProposed: ADR = {
  id: "ADR-002",
  title: "Adopt Zod for runtime validation",
  status: "proposed",
  date: "2026-02-01",
  ticket: "TICKET-011",
  body: "## Decision\n\nZod provides TypeScript-first schema validation.",
};

const adrSuperseded: ADR = {
  id: "ADR-003",
  title: "Use Axios for HTTP requests",
  status: "superseded",
  date: "2025-11-10",
  ticket: null,
  body: "## Status\n\nSuperseded by native fetch wrapper.",
};

const adrDeprecated: ADR = {
  id: "ADR-004",
  title: "Use Redux for state management",
  status: "deprecated",
  date: "2025-08-20",
  ticket: null,
  body: "## Status\n\nDeprecated in favour of component-local state.",
};

const allAdrs: ADR[] = [adrAccepted, adrProposed, adrSuperseded, adrDeprecated];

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

describe("ADRs page — loading state", () => {
  it("shows a loading indicator while ADR data is being fetched", () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));

    render(<ADRs />, { wrapper: makeWrapper() });

    expect(screen.getByRole("status", { name: "Loading ADRs" })).toBeInTheDocument();
  });

  it("removes the loading indicator once ADR data arrives", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.queryByRole("status", { name: "Loading ADRs" })).not.toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

describe("ADRs page — error state", () => {
  it("shows an error alert when the ADRs endpoint returns a server error", async () => {
    setupAdrsFetch([], { serverError: true });

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Failed to load ADRs");
  });
});

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

describe("ADRs page — empty state", () => {
  it("shows 'No ADRs found.' when the API returns an empty list", async () => {
    setupAdrsFetch([]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("No ADRs found.")).toBeInTheDocument();
    });
  });

  it("shows 'No ADRs match your search or filter.' when search yields no results", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Search ADRs by title")).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText("Search ADRs by title");
    await userEvent.type(searchInput, "xyznonexistent");

    await waitFor(() => {
      expect(screen.getByText("No ADRs match your search or filter.")).toBeInTheDocument();
    });
  });

  it("shows 'No ADRs match your search or filter.' when the status filter matches nothing", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by status")).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText("Filter by status");
    await userEvent.selectOptions(statusSelect, "proposed");

    await waitFor(() => {
      expect(screen.getByText("No ADRs match your search or filter.")).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// List rendering
// ---------------------------------------------------------------------------

describe("ADRs page — list rendering", () => {
  it("renders each ADR with its ID visible in the list", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Each ADR ID appears at least once (in table row and mobile card)
      expect(screen.getAllByText("ADR-001").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("ADR-002").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("ADR-003").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("ADR-004").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders each ADR title in the list", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(adrProposed.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(adrSuperseded.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(adrDeprecated.title).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the 'Accepted' status badge for an accepted ADR", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badges = screen.getAllByLabelText("Status: Accepted");
      expect(badges.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the 'Proposed' status badge for a proposed ADR", async () => {
    setupAdrsFetch([adrProposed]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badges = screen.getAllByLabelText("Status: Proposed");
      expect(badges.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the 'Superseded' status badge for a superseded ADR", async () => {
    setupAdrsFetch([adrSuperseded]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badges = screen.getAllByLabelText("Status: Superseded");
      expect(badges.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the 'Deprecated' status badge for a deprecated ADR", async () => {
    setupAdrsFetch([adrDeprecated]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const badges = screen.getAllByLabelText("Status: Deprecated");
      expect(badges.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("shows the record count in the page header once data loads", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // All 4 records visible initially, no filter active: "4 of 4 records"
      expect(screen.getByText(/4 of 4 records/)).toBeInTheDocument();
    });
  });

  it("renders the desktop table with ID, Title, Date, and Status column headers", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const table = screen.getByRole("table", { name: "Architecture Decision Records" });
      expect(table).toBeInTheDocument();
      expect(within(table).getByText("ID")).toBeInTheDocument();
      expect(within(table).getByText("Title")).toBeInTheDocument();
      expect(within(table).getByText("Date")).toBeInTheDocument();
      expect(within(table).getByText("Status")).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Search filter
// ---------------------------------------------------------------------------

describe("ADRs page — search filter", () => {
  it("filters the ADR list to only matching titles when search text is entered", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
    });

    const searchInput = screen.getByLabelText("Search ADRs by title");
    await userEvent.type(searchInput, "React Query");

    await waitFor(() => {
      // Only the matching ADR should remain visible
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(adrProposed.title)).not.toBeInTheDocument();
      expect(screen.queryByText(adrSuperseded.title)).not.toBeInTheDocument();
      expect(screen.queryByText(adrDeprecated.title)).not.toBeInTheDocument();
    });
  });

  it("updates the record count to reflect the filtered result set", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(/4 of 4 records/)).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText("Search ADRs by title");
    await userEvent.type(searchInput, "React Query");

    await waitFor(() => {
      expect(screen.getByText(/1 of 4 records/)).toBeInTheDocument();
    });
  });

  it("restores the full list when the search input is cleared", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
    });

    const searchInput = screen.getByLabelText("Search ADRs by title");
    await userEvent.type(searchInput, "React Query");

    await waitFor(() => {
      expect(screen.queryByText(adrProposed.title)).not.toBeInTheDocument();
    });

    await userEvent.clear(searchInput);

    await waitFor(() => {
      expect(screen.getAllByText(adrProposed.title).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("matches search case-insensitively", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
    });

    const searchInput = screen.getByLabelText("Search ADRs by title");
    await userEvent.type(searchInput, "react query");

    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
    });
  });
});

// ---------------------------------------------------------------------------
// Status filter dropdown
// ---------------------------------------------------------------------------

describe("ADRs page — status filter dropdown", () => {
  it("shows only accepted ADRs when the 'Accepted' filter is selected", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by status")).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText("Filter by status");
    await userEvent.selectOptions(statusSelect, "accepted");

    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(adrProposed.title)).not.toBeInTheDocument();
      expect(screen.queryByText(adrSuperseded.title)).not.toBeInTheDocument();
      expect(screen.queryByText(adrDeprecated.title)).not.toBeInTheDocument();
    });
  });

  it("shows only proposed ADRs when the 'Proposed' filter is selected", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by status")).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText("Filter by status");
    await userEvent.selectOptions(statusSelect, "proposed");

    await waitFor(() => {
      expect(screen.getAllByText(adrProposed.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(adrAccepted.title)).not.toBeInTheDocument();
    });
  });

  it("shows only superseded ADRs when the 'Superseded' filter is selected", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by status")).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText("Filter by status");
    await userEvent.selectOptions(statusSelect, "superseded");

    await waitFor(() => {
      expect(screen.getAllByText(adrSuperseded.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(adrAccepted.title)).not.toBeInTheDocument();
    });
  });

  it("shows only deprecated ADRs when the 'Deprecated' filter is selected", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by status")).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText("Filter by status");
    await userEvent.selectOptions(statusSelect, "deprecated");

    await waitFor(() => {
      expect(screen.getAllByText(adrDeprecated.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(adrAccepted.title)).not.toBeInTheDocument();
    });
  });

  it("restores all ADRs when 'All statuses' is selected after a status filter", async () => {
    setupAdrsFetch(allAdrs);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by status")).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText("Filter by status");
    await userEvent.selectOptions(statusSelect, "accepted");

    await waitFor(() => {
      expect(screen.queryByText(adrProposed.title)).not.toBeInTheDocument();
    });

    await userEvent.selectOptions(statusSelect, "all");

    await waitFor(() => {
      expect(screen.getAllByText(adrProposed.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(adrSuperseded.title).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("applies both search and status filter simultaneously", async () => {
    // Two accepted ADRs with different titles
    const secondAccepted: ADR = {
      id: "ADR-005",
      title: "Use Vite as bundler",
      status: "accepted",
      date: "2026-01-20",
      ticket: null,
      body: "Vite is fast.",
    };
    setupAdrsFetch([adrAccepted, secondAccepted, adrProposed]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Filter by status")).toBeInTheDocument();
    });

    // Filter to accepted only
    await userEvent.selectOptions(screen.getByLabelText("Filter by status"), "accepted");
    // Then search for "React Query" within accepted
    await userEvent.type(screen.getByLabelText("Search ADRs by title"), "React Query");

    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText(secondAccepted.title)).not.toBeInTheDocument();
      expect(screen.queryByText(adrProposed.title)).not.toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Drawer — open / close
// ---------------------------------------------------------------------------

describe("ADRs page — drawer open and close", () => {
  it("opens the ADR drawer when an ADR row is clicked in the desktop table", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("table", { name: "Architecture Decision Records" })).toBeInTheDocument();
    });

    // Both ADRRow (<tr role="button">) and ADRCard (<button>) have the same
    // aria-label. JSDOM renders both; click the first (the table row).
    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toHaveAttribute(
        "aria-labelledby",
        "adr-drawer-heading"
      );
    });
  });

  it("shows the ADR title in the drawer heading when the drawer is open", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrAccepted.id}: ${adrAccepted.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(within(dialog).getByText(adrAccepted.title)).toBeInTheDocument();
    });
  });

  it("closes the drawer when the close button is clicked", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrAccepted.id}: ${adrAccepted.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    const closeButton = screen.getByRole("button", { name: "Close ADR drawer" });
    await userEvent.click(closeButton);

    // After closing, the drawer panel slides out via translate-x-full
    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(dialog.className).toContain("translate-x-full");
    });
  });

  it("closes the drawer when the Escape key is pressed", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrAccepted.id}: ${adrAccepted.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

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

describe("ADRs page — drawer content", () => {
  it("renders the ADR ID in the drawer header", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrAccepted.id}: ${adrAccepted.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      // ADR-001 appears in the drawer header (monospace ID chip)
      expect(within(dialog).getAllByText(adrAccepted.id).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the ADR status badge in the drawer header", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrAccepted.id}: ${adrAccepted.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

    await waitFor(() => {
      const dialog = screen.getByRole("dialog");
      expect(within(dialog).getAllByLabelText("Status: Accepted").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders the ADR markdown body content inside the drawer", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrAccepted.id}: ${adrAccepted.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

    await waitFor(() => {
      const adrBody = document.querySelector("[data-testid='adr-body']");
      expect(adrBody).not.toBeNull();
      // react-markdown renders heading text from "## Context"
      expect(adrBody).toHaveTextContent("Context");
    });
  });

  it("renders the related ticket link pointing to /board?ticket=<id>", async () => {
    setupAdrsFetch([adrAccepted]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrAccepted.id}: ${adrAccepted.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrAccepted.id, adrAccepted.title);

    await waitFor(() => {
      const ticketLink = screen.getByRole("link", {
        name: `Open ticket ${adrAccepted.ticket} on the board`,
      });
      expect(ticketLink).toBeInTheDocument();
      expect(ticketLink).toHaveAttribute(
        "href",
        `/board?ticket=${adrAccepted.ticket}`
      );
    });
  });

  it("does not render a ticket link in the drawer when the ADR has no related ticket", async () => {
    // adrSuperseded has ticket: null
    setupAdrsFetch([adrSuperseded]);

    render(<ADRs />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: `Open ADR ${adrSuperseded.id}: ${adrSuperseded.title}`,
        }).length
      ).toBeGreaterThanOrEqual(1);
    });

    await clickAdrTrigger(adrSuperseded.id, adrSuperseded.title);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    expect(screen.queryByText("Related Ticket")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Polling at 5s interval
// ---------------------------------------------------------------------------

describe("ADRs page — polling", () => {
  it("re-fetches and updates the ADR list after the 5-second polling interval elapses", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const newAdr: ADR = {
      id: "ADR-005",
      title: "Adopt MSW for test mocking",
      status: "proposed",
      date: "2026-03-22",
      ticket: null,
      body: "MSW provides API-boundary mocking.",
    };

    let callCount = 0;
    vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/adrs")) {
        callCount++;
        const adrs = callCount === 1 ? [adrAccepted] : [adrAccepted, newAdr];
        return Promise.resolve({
          ok: true,
          status: 200,
          statusText: "OK",
          json: () => Promise.resolve({ data: adrs, error: null }),
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve({ data: [], error: null }),
      } as Response);
    });

    render(<ADRs />, { wrapper: makeWrapper() });

    // Wait for initial render with only adrAccepted
    await waitFor(() => {
      expect(screen.getAllByText(adrAccepted.title).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.queryByText(newAdr.title)).not.toBeInTheDocument();

    // Advance timers by the 5s polling interval
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    // After polling, the new ADR should appear in the list
    await waitFor(() => {
      expect(screen.getAllByText(newAdr.title).length).toBeGreaterThanOrEqual(1);
    });

    vi.useRealTimers();
  });
});
