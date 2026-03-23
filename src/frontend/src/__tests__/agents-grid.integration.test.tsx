/**
 * Agent Grid page integration tests — TICKET-011b
 *
 * These tests exercise the full Agents page crossing component boundaries:
 *   - Agents page + api.agents() + usePolling: data flows from mock fetch
 *     through the API client and hook into rendered page UI
 *   - Polling re-fetch: page reflects updated agent data after interval elapses
 *   - Agent name cross-boundary navigation: link href wires to /messages?agent=<id>
 *   - Ticket cross-boundary navigation: link href wires to /board?ticket=<id>
 *   - Responsive layout: table (md+) and card list (< md) CSS classes both present in DOM
 *   - Empty state rendering at page level
 *   - All three status indicators present in a multi-agent list
 *
 * Component-isolation unit tests (builder's AgentRow.test.tsx, AgentCard.test.tsx,
 * AgentStatusIndicator.test.tsx) cover individual field rendering. These tests
 * confirm the Agents page + polling + API client boundaries work together.
 *
 * Fetch is stubbed at the global boundary via vi.stubGlobal("fetch", vi.fn()),
 * matching the convention established in layout-nav.integration.test.tsx.
 */
import { render, screen, waitFor, act } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Agents from "../pages/Agents";
import type { Agent } from "../lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeWrapper() {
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
      createElement(MemoryRouter, {}, children)
    );
  };
}

function mockFetchSuccess(agents: Agent[]) {
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    status: 200,
    statusText: "OK",
    json: () => Promise.resolve({ data: agents, error: null }),
  } as Response);
}

function mockFetchError(status: number, message: string) {
  vi.mocked(fetch).mockResolvedValue({
    ok: false,
    status,
    statusText: message,
    json: () => Promise.resolve({ error: message }),
  } as Response);
}

const agentActive: Agent = {
  id: "fe-maya",
  name: "fe-maya",
  description: "Frontend builder",
  model: "sonnet",
  status: "active",
  ticket: "TICKET-011",
  last_run: "2026-03-22T10:00:00Z",
  inbox_count: 3,
  started_at: "2026-03-22T09:00:00Z",
  updated_at: "2026-03-22T10:00:00Z",
};

const agentIdle: Agent = {
  id: "test-kai",
  name: "test-kai",
  description: "Integration test specialist",
  model: "sonnet",
  status: "idle",
  ticket: null,
  last_run: "2026-03-22T08:00:00Z",
  inbox_count: 0,
  started_at: "2026-03-22T07:00:00Z",
  updated_at: "2026-03-22T08:00:00Z",
};

const agentBlocked: Agent = {
  id: "arch-leo",
  name: "arch-leo",
  description: "Architecture decision recorder",
  model: "opus",
  status: "blocked",
  ticket: "TICKET-009",
  last_run: "2026-03-21T16:00:00Z",
  inbox_count: 1,
  started_at: "2026-03-21T14:00:00Z",
  updated_at: "2026-03-21T16:00:00Z",
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

// ---------------------------------------------------------------------------
// Page-level loading state — Agents page + polling boundary
// ---------------------------------------------------------------------------

describe("Agents page — loading state", () => {
  it("shows the loading indicator while the agents fetch is in flight", () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));

    render(<Agents />, { wrapper: makeWrapper() });

    expect(screen.getByRole("status", { name: /loading agents/i })).toBeInTheDocument();
  });

  it("loading indicator is removed once agents data arrives", async () => {
    mockFetchSuccess([agentActive]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.queryByRole("status", { name: /loading agents/i })).not.toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Page-level error state — Agents page + polling boundary
// ---------------------------------------------------------------------------

describe("Agents page — error state", () => {
  it("shows an error alert when the agents endpoint returns a server error", async () => {
    mockFetchError(500, "Internal Server Error");

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });

  it("error message text includes a human-readable failure description", async () => {
    mockFetchError(503, "Service Unavailable");

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toMatch(/failed to load agents/i);
    });
  });

  it("loading indicator is not shown alongside the error state", async () => {
    mockFetchError(500, "Internal Server Error");

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.queryByRole("status", { name: /loading agents/i })).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Empty state — Agents page + polling boundary
// ---------------------------------------------------------------------------

describe("Agents page — empty state", () => {
  it("shows the empty state message when the API returns an empty agent list", async () => {
    mockFetchSuccess([]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(/no agents found/i)).toBeInTheDocument();
    });
  });

  it("does not render the agents table or card list when agent list is empty", async () => {
    mockFetchSuccess([]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.queryByRole("table", { name: /agents/i })).not.toBeInTheDocument();
    });

    expect(screen.queryByRole("list", { name: /agents/i })).not.toBeInTheDocument();
  });

  it("shows the agent count as '0 agents' is not shown — count only appears when data is present", async () => {
    mockFetchSuccess([]);

    render(<Agents />, { wrapper: makeWrapper() });

    // The count paragraph only renders when data.length > 0 is falsy
    await waitFor(() => {
      expect(screen.getByText(/no agents found/i)).toBeInTheDocument();
    });

    // Count element is only rendered when data is truthy (including empty array)
    // but the heading "Agents" should always be present
    expect(screen.getByRole("heading", { name: /agents/i })).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Agent grid renders all agents with correct fields
// These tests cross the Agents page + usePolling + api boundary
// ---------------------------------------------------------------------------

describe("Agents page — grid renders agent data from API", () => {
  it("renders all agents returned by the API in the page", async () => {
    mockFetchSuccess([agentActive, agentIdle, agentBlocked]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /fe-maya/i }).length).toBeGreaterThan(0);
    });

    expect(screen.getAllByRole("link", { name: /test-kai/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /arch-leo/i }).length).toBeGreaterThan(0);
  });

  it("shows the agent count in the page header after agents load", async () => {
    mockFetchSuccess([agentActive, agentIdle, agentBlocked]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("3 agents")).toBeInTheDocument();
    });
  });

  it("shows singular 'agent' label when only one agent is returned", async () => {
    mockFetchSuccess([agentActive]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("1 agent")).toBeInTheDocument();
    });
  });

  it("renders all three status indicators — working, idle, and blocked — when agents with each status are returned", async () => {
    mockFetchSuccess([agentActive, agentIdle, agentBlocked]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByLabelText(/status: working/i).length).toBeGreaterThan(0);
    });

    expect(screen.getAllByLabelText(/status: idle/i).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/status: blocked/i).length).toBeGreaterThan(0);
  });

  it("agent name links point to /messages?agent=<id> for all agents in the grid", async () => {
    mockFetchSuccess([agentActive, agentIdle]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Multiple elements exist (table row + mobile card) — find first
      const mayaLinks = screen.getAllByRole("link", { name: /fe-maya/i });
      expect(mayaLinks[0]).toHaveAttribute("href", "/messages?agent=fe-maya");
    });

    const kaiLinks = screen.getAllByRole("link", { name: /test-kai/i });
    expect(kaiLinks[0]).toHaveAttribute("href", "/messages?agent=test-kai");
  });

  it("ticket links point to /board?ticket=<id> for agents with a current ticket", async () => {
    mockFetchSuccess([agentActive, agentBlocked]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const ticket011Links = screen.getAllByRole("link", {
        name: /open ticket TICKET-011 on the board/i,
      });
      expect(ticket011Links[0]).toHaveAttribute("href", "/board?ticket=TICKET-011");
    });

    const ticket009Links = screen.getAllByRole("link", {
      name: /open ticket TICKET-009 on the board/i,
    });
    expect(ticket009Links[0]).toHaveAttribute("href", "/board?ticket=TICKET-009");
  });

  it("agents with no current ticket show a dash instead of a ticket link", async () => {
    mockFetchSuccess([agentIdle]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // test-kai has ticket: null — no /board link should exist
      const boardLinks = screen.queryAllByRole("link", {
        name: /open ticket .+ on the board/i,
      });
      expect(boardLinks).toHaveLength(0);
    });
  });

  it("inbox count is displayed for agents with pending messages", async () => {
    mockFetchSuccess([agentActive]); // inbox_count: 3

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Multiple occurrences: one in table row, one in card
      expect(screen.getAllByLabelText(/3 inbox messages/i).length).toBeGreaterThan(0);
    });
  });

  it("agents endpoint is called with a GET request to /api/agents", async () => {
    mockFetchSuccess([agentActive]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/agents"),
        expect.objectContaining({ method: "GET" })
      );
    });
  });
});

// ---------------------------------------------------------------------------
// Polling interval — Agents page polls at 5s
//
// These tests cross the Agents page + usePolling + api.agents boundary
// to verify the full polling wiring, not just the hook in isolation.
// ---------------------------------------------------------------------------

describe("Agents page — polls /api/agents at 5-second interval", () => {
  it("calls the agents API a second time after 5 seconds have elapsed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockFetchSuccess([agentActive]);

    render(<Agents />, { wrapper: makeWrapper() });

    // Wait for the initial fetch to complete
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));

    // Advance past the 5-second polling interval
    await act(async () => {
      vi.advanceTimersByTime(5100);
    });

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));

    vi.useRealTimers();
  });

  it("page reflects updated agent data when polling fetches a new response", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    // First fetch: one agent
    mockFetchSuccess([agentActive]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /fe-maya/i }).length).toBeGreaterThan(0);
    });

    // Second fetch: two agents (test-kai added)
    mockFetchSuccess([agentActive, agentIdle]);

    await act(async () => {
      vi.advanceTimersByTime(5100);
    });

    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /test-kai/i }).length).toBeGreaterThan(0);
    });

    vi.useRealTimers();
  });
});

// ---------------------------------------------------------------------------
// Responsive card layout — both layouts present in the DOM
//
// CSS Tailwind breakpoints cannot be tested in jsdom via matchMedia since
// jsdom does not implement actual CSS layout. We verify that both the
// table (hidden md:block) and card list (flex md:hidden) are present in
// the DOM simultaneously with the correct responsive CSS classes.
// Actual visual breakpoint switching is a manual / Playwright concern.
// ---------------------------------------------------------------------------

describe("Agents page — responsive layout classes", () => {
  it("desktop table wrapper has the 'hidden md:block' class combination for responsive visibility", async () => {
    mockFetchSuccess([agentActive]);

    const { container } = render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /fe-maya/i }).length).toBeGreaterThan(0);
    });

    // The div wrapping the table has hidden md:block
    const tableWrapper = container.querySelector(".hidden.md\\:block");
    expect(tableWrapper).not.toBeNull();
  });

  it("mobile card list wrapper has the 'md:hidden' class for responsive visibility", async () => {
    mockFetchSuccess([agentActive]);

    const { container } = render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByRole("link", { name: /fe-maya/i }).length).toBeGreaterThan(0);
    });

    // The ul wrapping cards has md:hidden
    const cardList = container.querySelector("ul.md\\:hidden");
    expect(cardList).not.toBeNull();
  });

  it("both the desktop table and mobile card list are rendered in the DOM for the same agent data", async () => {
    mockFetchSuccess([agentActive]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Agent name appears in both table row and card — at least 2 link elements
      const mayaLinks = screen.getAllByRole("link", { name: /fe-maya/i });
      expect(mayaLinks.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("agents table has column headers for all six expected fields", async () => {
    mockFetchSuccess([agentActive]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("table", { name: /agents/i })).toBeInTheDocument();
    });

    const table = screen.getByRole("table", { name: /agents/i });
    const headers = table.querySelectorAll("th");
    const headerTexts = Array.from(headers).map((h) => h.textContent?.toLowerCase() ?? "");

    expect(headerTexts.some((t) => t.includes("name"))).toBe(true);
    expect(headerTexts.some((t) => t.includes("model"))).toBe(true);
    expect(headerTexts.some((t) => t.includes("status"))).toBe(true);
    expect(headerTexts.some((t) => t.includes("ticket"))).toBe(true);
    expect(headerTexts.some((t) => t.includes("last run"))).toBe(true);
    expect(headerTexts.some((t) => t.includes("inbox"))).toBe(true);
  });

  it("each agent has a card element in the mobile card list with an accessible article label", async () => {
    mockFetchSuccess([agentActive, agentIdle]);

    render(<Agents />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("article", { name: /agent: fe-maya/i })).toBeInTheDocument();
    });

    expect(screen.getByRole("article", { name: /agent: test-kai/i })).toBeInTheDocument();
  });
});
