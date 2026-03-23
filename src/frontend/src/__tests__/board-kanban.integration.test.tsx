/**
 * Board (Kanban) page integration tests — TICKET-012b
 *
 * These tests exercise the full Board page crossing component boundaries:
 *   - Board + usePolling + api.tickets: data flows from mock fetch through
 *     the API client and hook into rendered Kanban columns
 *   - Board + TicketCard: cards render ID, title, priority indicator,
 *     assigned agent, model badge, and blocked flag
 *   - Board + TicketDrawer: clicking a card opens the detail drawer with
 *     matching ticket data, messages, and related ADRs
 *   - ?ticket= URL param deep-link: Board reads search param and opens the
 *     drawer immediately on mount for the matching ticket
 *   - DONE column collapsible: expand/collapse toggles ticket list visibility
 *   - Drawer interactions: Escape key and overlay click both close the drawer
 *   - Polling at 5s interval: page reflects updated ticket data after interval
 *   - Error state: board renders an alert when /api/tickets returns a server error
 *
 * Builder unit tests cover individual TicketCard and TicketDrawer field rendering.
 * These tests confirm the Board page + polling + API client + routing boundaries
 * work together end-to-end.
 *
 * Fetch is stubbed at the global boundary via vi.stubGlobal("fetch", vi.fn()),
 * matching the convention established in agents-grid.integration.test.tsx.
 * Multiple concurrent fetches (tickets, agents, messages, ADRs) are handled by
 * routing mock responses by URL.
 *
 * Note on /api/messages/ticket/<id>: Board.tsx uses get<{data,error}>() for this
 * endpoint and manually unwraps the envelope (.then(e => e.data)), matching the
 * { data, error } contract returned by all backend endpoints. Mock returns the
 * envelope shape { data: Message[], error: null } so that drawerMessages resolves
 * to Message[] as the component expects.
 *
 * Note on drawer close assertions: TicketDrawer stays in the DOM when closed,
 * toggling between translate-x-0 (open) and translate-x-full (closed) via CSS.
 * Tests verify the close action by checking the CSS transform class, not DOM removal.
 */
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Board from "../pages/Board";
import type { Ticket, Agent, Message, ADR } from "../lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeWrapper(initialPath = "/board") {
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
 * Routes mock fetch responses by URL substring.
 * Board makes 4 concurrent fetches: /api/tickets, /api/agents,
 * /api/messages/ticket/<id>, /api/adrs. Each needs its own response shape.
 *
 * All endpoints — /api/tickets, /api/agents, /api/adrs, /api/messages/ticket/<id>
 * — return the { data, error } envelope. Board.tsx uses get() with manual envelope
 * unwrapping for the messages endpoint (.then(e => e.data)), so the mock returns
 * the same envelope shape as all other endpoints.
 */
function setupFetchRouter(overrides: {
  tickets?: Ticket[];
  agents?: Agent[];
  messages?: Message[];
  adrs?: ADR[];
  ticketsError?: boolean;
}) {
  vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();

    if (url.includes("/api/tickets") && !url.includes("/ticket/")) {
      if (overrides.ticketsError) {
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
        json: () => Promise.resolve({ data: overrides.tickets ?? [], error: null }),
      } as Response);
    }

    if (url.includes("/api/agents")) {
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve({ data: overrides.agents ?? [], error: null }),
      } as Response);
    }

    if (url.includes("/api/messages/ticket/")) {
      // Board.tsx uses get<{data, error}>() for this endpoint and manually unwraps
      // the envelope (.then(e => e.data)). Return the { data, error } envelope shape
      // to match the real backend contract.
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve({ data: overrides.messages ?? [], error: null }),
      } as Response);
    }

    if (url.includes("/api/adrs")) {
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve({ data: overrides.adrs ?? [], error: null }),
      } as Response);
    }

    // Fallback: empty success
    return Promise.resolve({
      ok: true,
      status: 200,
      statusText: "OK",
      json: () => Promise.resolve({ data: [], error: null }),
    } as Response);
  });
}

/** Returns the drawer panel element (stays in DOM even when closed). */
function getDrawerPanel(container: HTMLElement): Element | null {
  return container.querySelector('[role="dialog"]');
}

/**
 * Checks whether the drawer panel is visually open.
 * TicketDrawer uses translate-x-0 (open) vs translate-x-full (closed).
 */
function isDrawerOpen(container: HTMLElement): boolean {
  const panel = getDrawerPanel(container);
  return panel !== null && panel.classList.contains("translate-x-0");
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const ticketBacklog: Ticket = {
  id: "TICKET-001",
  title: "Initial project setup",
  status: "backlog",
  blocked: false,
  assigned_to: null,
  created_by: "pm-ada",
  priority: "low",
  message_count: 0,
  created_at: "2026-03-01T09:00:00Z",
  updated_at: "2026-03-01T09:00:00Z",
};

const ticketInProgress: Ticket = {
  id: "TICKET-002",
  title: "Build the Kanban board",
  status: "in_progress",
  blocked: false,
  assigned_to: "fe-maya",
  created_by: "pm-ada",
  priority: "high",
  message_count: 3,
  created_at: "2026-03-10T09:00:00Z",
  updated_at: "2026-03-22T09:00:00Z",
};

const ticketBlocked: Ticket = {
  id: "TICKET-003",
  title: "Blocked database migration",
  status: "in_progress",
  blocked: true,
  assigned_to: "be-silas",
  created_by: "pm-ada",
  priority: "critical",
  message_count: 5,
  created_at: "2026-03-15T09:00:00Z",
  updated_at: "2026-03-22T10:00:00Z",
};

const ticketReview: Ticket = {
  id: "TICKET-004",
  title: "Code review for auth flow",
  status: "review",
  blocked: false,
  assigned_to: "sec-knox",
  created_by: "pm-ada",
  priority: "medium",
  message_count: 2,
  created_at: "2026-03-18T09:00:00Z",
  updated_at: "2026-03-22T11:00:00Z",
};

const ticketDone: Ticket = {
  id: "TICKET-005",
  title: "Frontend scaffold",
  status: "done",
  blocked: false,
  assigned_to: "fe-maya",
  created_by: "pm-ada",
  priority: "medium",
  message_count: 4,
  created_at: "2026-03-05T09:00:00Z",
  updated_at: "2026-03-20T09:00:00Z",
};

const ticketSprint: Ticket = {
  id: "TICKET-006",
  title: "Sprint planning ticket",
  status: "sprint",
  blocked: false,
  assigned_to: "test-kai",
  created_by: "pm-ada",
  priority: "medium",
  message_count: 1,
  created_at: "2026-03-20T09:00:00Z",
  updated_at: "2026-03-22T08:00:00Z",
};

const agentMaya: Agent = {
  id: "fe-maya",
  name: "fe-maya",
  description: "Frontend builder",
  model: "sonnet",
  status: "active",
  ticket: "TICKET-002",
  last_run: "2026-03-22T09:00:00Z",
  inbox_count: 0,
  started_at: "2026-03-22T08:00:00Z",
  updated_at: "2026-03-22T09:00:00Z",
};

const agentSilas: Agent = {
  id: "be-silas",
  name: "be-silas",
  description: "Backend builder",
  model: "haiku",
  status: "blocked",
  ticket: "TICKET-003",
  last_run: "2026-03-22T10:00:00Z",
  inbox_count: 2,
  started_at: "2026-03-22T08:00:00Z",
  updated_at: "2026-03-22T10:00:00Z",
};

const agentKai: Agent = {
  id: "test-kai",
  name: "test-kai",
  description: "Integration test specialist",
  model: "sonnet",
  status: "active",
  ticket: "TICKET-006",
  last_run: "2026-03-22T08:00:00Z",
  inbox_count: 0,
  started_at: "2026-03-22T07:00:00Z",
  updated_at: "2026-03-22T08:00:00Z",
};

const messageForTicket002: Message = {
  id: "msg-001",
  from_agent: "fe-maya",
  to_agent: "pm-ada",
  ticket_id: "TICKET-002",
  type: "handoff",
  requires_response: false,
  body: "Board page is complete and ready for review.",
  timestamp: "2026-03-22T09:30:00Z",
};

const adrRelatedToTicket002: ADR = {
  id: "ADR-007",
  title: "Use React Query for data fetching",
  status: "accepted",
  date: "2026-03-10",
  ticket: "TICKET-002",
  body: "We chose React Query for its polling and caching capabilities.",
};

const allTickets = [ticketBacklog, ticketInProgress, ticketBlocked, ticketReview, ticketDone, ticketSprint];
const allAgents = [agentMaya, agentSilas, agentKai];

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

describe("Board page — loading state", () => {
  it("shows a loading skeleton while tickets are being fetched", () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    // ColumnsSkeleton renders a div with aria-busy="true" and aria-label
    const skeleton = container.querySelector('[aria-busy="true"]');
    expect(skeleton).not.toBeNull();
    expect(skeleton).toHaveAttribute("aria-label", "Loading board columns");
  });

  it("removes the loading skeleton once tickets data arrives", async () => {
    setupFetchRouter({ tickets: [ticketBacklog] });

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(container.querySelector('[aria-busy="true"]')).toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

describe("Board page — error state", () => {
  it("shows an error alert when the tickets endpoint returns a server error", async () => {
    setupFetchRouter({ ticketsError: true });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });

  it("error message includes a human-readable failure description", async () => {
    setupFetchRouter({ ticketsError: true });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toMatch(/failed to load board/i);
    });
  });

  it("loading skeleton is not shown alongside the error state", async () => {
    setupFetchRouter({ ticketsError: true });

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 5 columns render with correct headers and ticket counts
// ---------------------------------------------------------------------------

describe("Board page — 5 columns render with correct headers", () => {
  it("renders all five Kanban columns after tickets load", async () => {
    setupFetchRouter({ tickets: allTickets, agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("region", { name: /kanban board/i })).toBeInTheDocument();
    });

    expect(screen.getByRole("region", { name: /backlog column/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /sprint column/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /in progress column/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /review column/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /done column/i })).toBeInTheDocument();
  });

  it("each column header shows the correct label text", async () => {
    setupFetchRouter({ tickets: [] });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("region", { name: /kanban board/i })).toBeInTheDocument();
    });

    const board = screen.getByRole("region", { name: /kanban board/i });
    const headings = board.querySelectorAll("h2");
    const headingTexts = Array.from(headings).map((h) => h.textContent?.toLowerCase() ?? "");

    expect(headingTexts.some((t) => t.includes("backlog"))).toBe(true);
    expect(headingTexts.some((t) => t.includes("sprint"))).toBe(true);
    expect(headingTexts.some((t) => t.includes("in progress"))).toBe(true);
    expect(headingTexts.some((t) => t.includes("review"))).toBe(true);
    expect(headingTexts.some((t) => t.includes("done"))).toBe(true);
  });

  it("each column shows the correct ticket count in its badge", async () => {
    setupFetchRouter({ tickets: allTickets, agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("region", { name: /backlog column, 1 ticket/i })).toBeInTheDocument();
    });

    expect(screen.getByRole("region", { name: /sprint column, 1 ticket/i })).toBeInTheDocument();
    // Two tickets are in_progress (ticketInProgress and ticketBlocked)
    expect(screen.getByRole("region", { name: /in progress column, 2 ticket/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /review column, 1 ticket/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /done column, 1 ticket/i })).toBeInTheDocument();
  });

  it("shows 'No tickets' placeholder in an empty column", async () => {
    // Only provide tickets for backlog — other columns will be empty
    setupFetchRouter({ tickets: [ticketBacklog] });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getAllByText(/no tickets/i).length).toBeGreaterThan(0);
    });
  });

  it("page header shows total ticket count and blocked count", async () => {
    // 6 tickets total, 1 blocked (ticketBlocked)
    setupFetchRouter({ tickets: allTickets, agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(/6 tickets/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/1 blocked/i)).toBeInTheDocument();
  });

  it("tickets endpoint is called with a GET request to /api/tickets", async () => {
    setupFetchRouter({ tickets: [] });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/tickets"),
        expect.objectContaining({ method: "GET" })
      );
    });
  });
});

// ---------------------------------------------------------------------------
// Ticket cards show ID, title, priority indicator, assigned agent, model badge, blocked flag
// ---------------------------------------------------------------------------

describe("Board page — ticket cards render correct fields", () => {
  it("ticket card shows the ticket ID", async () => {
    setupFetchRouter({ tickets: [ticketBacklog], agents: [] });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("TICKET-001")).toBeInTheDocument();
    });
  });

  it("ticket card shows the ticket title", async () => {
    setupFetchRouter({ tickets: [ticketBacklog], agents: [] });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Initial project setup")).toBeInTheDocument();
    });
  });

  it("ticket card shows a priority indicator with accessible label for high priority", async () => {
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("img", { name: /high priority/i })).toBeInTheDocument();
    });
  });

  it("ticket card shows a priority indicator with accessible label for critical priority", async () => {
    setupFetchRouter({ tickets: [ticketBlocked], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("img", { name: /critical priority/i })).toBeInTheDocument();
    });
  });

  it("ticket card shows assigned agent name when a ticket has an assignee", async () => {
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("fe-maya")).toBeInTheDocument();
    });
  });

  it("ticket card shows the model badge for the assigned agent", async () => {
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    // fe-maya uses the "sonnet" model
    await waitFor(() => {
      expect(screen.getByText(/sonnet/i)).toBeInTheDocument();
    });
  });

  it("ticket card shows a blocked indicator for tickets with blocked: true", async () => {
    setupFetchRouter({ tickets: [ticketBlocked], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Card aria-label includes "— blocked"
      expect(
        screen.getByRole("button", { name: /TICKET-003.*blocked/i })
      ).toBeInTheDocument();
    });
  });

  it("ticket card does not show a blocked indicator for non-blocked tickets", async () => {
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /TICKET-002: Build the Kanban board$/i })
      ).toBeInTheDocument();
    });

    // The blocked label text should not appear in the card
    expect(screen.queryByLabelText("Blocked")).not.toBeInTheDocument();
  });

  it("ticket card without an assignee does not show an agent name or model badge", async () => {
    setupFetchRouter({ tickets: [ticketBacklog], agents: [] });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("TICKET-001")).toBeInTheDocument();
    });

    // No agent name should be present
    expect(screen.queryByText("fe-maya")).not.toBeInTheDocument();
    expect(screen.queryByText("be-silas")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Card click opens detail drawer
// ---------------------------------------------------------------------------

describe("Board page — card click opens ticket detail drawer", () => {
  it("clicking a ticket card opens the detail drawer", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    expect(isDrawerOpen(container)).toBe(true);
  });

  it("the detail drawer heading shows the clicked ticket's title", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    expect(screen.getByRole("dialog")).toHaveAccessibleName(/Build the Kanban board/i);
  });

  it("the detail drawer shows the ticket ID", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("TICKET-002");
  });

  it("the detail drawer shows the priority badge", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    expect(screen.getByLabelText(/priority: high/i)).toBeInTheDocument();
  });

  it("the detail drawer shows the assigned agent name", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("fe-maya");
  });

  it("the detail drawer shows the ticket status in the details section", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(/in progress/i);
  });

  it("the detail drawer shows the 'Message Thread' section", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent(/message thread/i);
  });

  it("the detail drawer shows a 'Blocked' badge when the selected ticket is blocked", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketBlocked], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-003/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-003/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toMatch(/blocked/i);
  });
});

// ---------------------------------------------------------------------------
// Drawer message thread — messages render when loaded
// ---------------------------------------------------------------------------

describe("Board page — drawer shows message thread from /api/messages/ticket/<id>", () => {
  it("the drawer shows a message from the message thread when messages are loaded", async () => {
    const user = userEvent.setup();
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      messages: [messageForTicket002],
    });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    await waitFor(() => {
      expect(screen.getByRole("article", { name: /message from fe-maya/i })).toBeInTheDocument();
    });
  });

  it("the drawer shows the message body text", async () => {
    const user = userEvent.setup();
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      messages: [messageForTicket002],
    });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    await waitFor(() => {
      expect(screen.getByText("Board page is complete and ready for review.")).toBeInTheDocument();
    });
  });

  it("the drawer shows 'No messages' placeholder when there are no messages for the ticket", async () => {
    const user = userEvent.setup();
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      messages: [],
    });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    await waitFor(() => {
      expect(screen.getByText(/no messages for this ticket yet/i)).toBeInTheDocument();
    });
  });

  // KB:fe-003
  // Explicit envelope-unwrapping assertion: Board.tsx calls get<{data,error}>() and
  // unwraps via .then(e => e.data). If the component passed the raw envelope object
  // to TicketDrawer instead of e.data, the drawer would receive an object (not an
  // array) and neither the message article role nor the sender text would render.
  // This test confirms the full Message[] is extracted from the { data, error }
  // envelope end-to-end — covering the TICKET-029 fix path explicitly.
  it("drawer message sender and body are both visible, confirming the { data, error } envelope from /api/messages/ticket/<id> was correctly unwrapped before rendering", async () => {
    const user = userEvent.setup();
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      messages: [messageForTicket002],
    });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    // Both the sender (from_agent) and body must be present.
    // If Board.tsx passed the raw envelope { data, error } instead of
    // envelope.data (Message[]), the drawer would render nothing or throw —
    // neither the article role nor the sender text would appear.
    await waitFor(() => {
      expect(screen.getByRole("article", { name: /message from fe-maya/i })).toBeInTheDocument();
    });
    expect(screen.getByText("Board page is complete and ready for review.")).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Drawer related ADRs
// ---------------------------------------------------------------------------

describe("Board page — drawer shows related ADRs", () => {
  it("the drawer shows an ADR section when there are ADRs linked to the ticket", async () => {
    const user = userEvent.setup();
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      adrs: [adrRelatedToTicket002],
    });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    await waitFor(() => {
      expect(screen.getByText(/related adrs/i)).toBeInTheDocument();
    });
  });

  it("the drawer shows the ADR title and ID for a linked ADR", async () => {
    const user = userEvent.setup();
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      adrs: [adrRelatedToTicket002],
    });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    await waitFor(() => {
      expect(screen.getByText("ADR-007")).toBeInTheDocument();
    });

    expect(screen.getByText("Use React Query for data fetching")).toBeInTheDocument();
  });

  it("ADRs not linked to the selected ticket are not shown in the drawer", async () => {
    const user = userEvent.setup();
    const adrForOtherTicket: ADR = {
      id: "ADR-001",
      title: "Use TypeScript",
      status: "accepted",
      date: "2026-01-01",
      ticket: "TICKET-999",
      body: "We use TypeScript across the board.",
    };
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      adrs: [adrForOtherTicket],
    });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));

    // The ADR for TICKET-999 should not appear since we're viewing TICKET-002
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    expect(screen.queryByText("ADR-001")).not.toBeInTheDocument();
    expect(screen.queryByText("Use TypeScript")).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// ?ticket= URL param deep-links to open drawer
// ---------------------------------------------------------------------------

describe("Board page — ?ticket= URL param opens the drawer on mount", () => {
  it("opens the drawer immediately when ?ticket=<id> is present in the URL", async () => {
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      messages: [],
    });

    const { container } = render(<Board />, { wrapper: makeWrapper("/board?ticket=TICKET-002") });

    // Drawer is open immediately (drawerOpen state initialized from URL param)
    await waitFor(() => {
      expect(isDrawerOpen(container)).toBe(true);
    });
  });

  it("the drawer opened via ?ticket= param shows the correct ticket title once tickets load", async () => {
    setupFetchRouter({
      tickets: [ticketInProgress],
      agents: allAgents,
      messages: [],
    });

    render(<Board />, { wrapper: makeWrapper("/board?ticket=TICKET-002") });

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toHaveAccessibleName(/Build the Kanban board/i);
    });
  });

  it("the drawer is not visually open when no ?ticket= param is present", async () => {
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    const { container } = render(<Board />, { wrapper: makeWrapper("/board") });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    expect(isDrawerOpen(container)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Drawer close interactions — Escape key and overlay click
// ---------------------------------------------------------------------------

describe("Board page — drawer can be closed", () => {
  it("pressing Escape while the drawer is open slides the drawer off-screen", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));
    expect(isDrawerOpen(container)).toBe(true);

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(isDrawerOpen(container)).toBe(false);
    });
  });

  it("clicking the close button inside the drawer slides the drawer off-screen", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));
    expect(isDrawerOpen(container)).toBe(true);

    await user.click(screen.getByRole("button", { name: /close ticket drawer/i }));

    await waitFor(() => {
      expect(isDrawerOpen(container)).toBe(false);
    });
  });

  it("clicking the overlay (backdrop) slides the drawer off-screen", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketInProgress], agents: allAgents });

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /TICKET-002/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /TICKET-002/i }));
    expect(isDrawerOpen(container)).toBe(true);

    // The overlay is the aria-hidden div with fixed inset-0 z-40 that sits behind the drawer
    const overlay = container.querySelector("[aria-hidden='true'].fixed.inset-0");
    expect(overlay).not.toBeNull();

    await user.click(overlay!);

    await waitFor(() => {
      expect(isDrawerOpen(container)).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// DONE column collapse/expand
// ---------------------------------------------------------------------------

describe("Board page — DONE column is collapsible", () => {
  it("the DONE column has a collapse/expand toggle button", async () => {
    setupFetchRouter({ tickets: [ticketDone], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /collapse done column/i })).toBeInTheDocument();
    });
  });

  it("clicking the collapse button hides the DONE column ticket list", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketDone], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Frontend scaffold")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /collapse done column/i }));

    expect(screen.queryByText("Frontend scaffold")).not.toBeInTheDocument();
  });

  it("clicking the expand button after collapsing restores the DONE column ticket list", async () => {
    const user = userEvent.setup();
    setupFetchRouter({ tickets: [ticketDone], agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Frontend scaffold")).toBeInTheDocument();
    });

    // Collapse
    await user.click(screen.getByRole("button", { name: /collapse done column/i }));
    expect(screen.queryByText("Frontend scaffold")).not.toBeInTheDocument();

    // Expand
    await user.click(screen.getByRole("button", { name: /expand done column/i }));
    expect(screen.getByText("Frontend scaffold")).toBeInTheDocument();
  });

  it("other columns do not have a collapse toggle button", async () => {
    setupFetchRouter({ tickets: allTickets, agents: allAgents });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("region", { name: /kanban board/i })).toBeInTheDocument();
    });

    // Only the Done column has a collapse/expand button
    expect(screen.queryByRole("button", { name: /collapse backlog column/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /collapse sprint column/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /collapse in progress column/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /collapse review column/i })).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Polling at 5s interval
// ---------------------------------------------------------------------------

describe("Board page — polls /api/tickets at 5-second interval", () => {
  it("calls the tickets API a second time after 5 seconds have elapsed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    setupFetchRouter({ tickets: [ticketBacklog] });

    const { container } = render(<Board />, { wrapper: makeWrapper() });

    // Wait for the initial fetch to settle (skeleton gone)
    await waitFor(() =>
      expect(container.querySelector('[aria-busy="true"]')).toBeNull()
    );

    const initialCallCount = vi.mocked(fetch).mock.calls.filter((args) => {
      const url = String(args[0]);
      return url.includes("/api/tickets") && !url.includes("/ticket/");
    }).length;

    expect(initialCallCount).toBeGreaterThanOrEqual(1);

    await act(async () => {
      vi.advanceTimersByTime(5100);
    });

    await waitFor(() => {
      const updatedCallCount = vi.mocked(fetch).mock.calls.filter((args) => {
        const url = String(args[0]);
        return url.includes("/api/tickets") && !url.includes("/ticket/");
      }).length;
      expect(updatedCallCount).toBeGreaterThan(initialCallCount);
    });

    vi.useRealTimers();
  });

  it("page reflects updated ticket data when polling fetches a new response", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    // First fetch: one ticket in backlog
    setupFetchRouter({ tickets: [ticketBacklog], agents: [] });

    render(<Board />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Initial project setup")).toBeInTheDocument();
    });

    // Second fetch: a new in-progress ticket appears
    setupFetchRouter({ tickets: [ticketBacklog, ticketInProgress], agents: allAgents });

    await act(async () => {
      vi.advanceTimersByTime(5100);
    });

    await waitFor(() => {
      expect(screen.getByText("Build the Kanban board")).toBeInTheDocument();
    });

    vi.useRealTimers();
  });
});

// ---------------------------------------------------------------------------
// Cross-boundary deep-link from AgentCard (/board?ticket=<id>)
// ---------------------------------------------------------------------------

describe("Board page — cross-boundary deep-link from AgentCard", () => {
  it("renders the open drawer for a ticket referenced by ?ticket= URL param matching an existing ticket", async () => {
    setupFetchRouter({
      tickets: [ticketBacklog, ticketInProgress, ticketDone],
      agents: allAgents,
      messages: [],
    });

    // Simulate the link that AgentCard generates: /board?ticket=TICKET-002
    const { container } = render(<Board />, { wrapper: makeWrapper("/board?ticket=TICKET-002") });

    await waitFor(() => {
      expect(isDrawerOpen(container)).toBe(true);
    });

    expect(screen.getByRole("dialog").textContent).toMatch(/Build the Kanban board/i);
  });

  it("does not show an open drawer when the ?ticket= param refers to a ticket not in the API response", async () => {
    setupFetchRouter({
      tickets: [ticketBacklog],
      agents: allAgents,
    });

    // ?ticket=TICKET-999 but the API only returns TICKET-001
    const { container } = render(<Board />, { wrapper: makeWrapper("/board?ticket=TICKET-999") });

    await waitFor(() => {
      expect(screen.getByText("Initial project setup")).toBeInTheDocument();
    });

    // TicketDrawer returns null when ticket is null — no dialog in DOM at all
    expect(getDrawerPanel(container)).toBeNull();
  });
});
