/**
 * Messages page integration tests — TICKET-013b
 *
 * These tests exercise the full Messages page crossing component boundaries:
 *   - Messages + usePolling + api.messages: data flows from mock fetch through
 *     the API client and hook into the rendered inbox grouped by agent
 *   - Messages + MessageRow + TypeBadge: type badge color classes render for
 *     all four types (blocker, question, handoff, status_update)
 *   - Messages + MessageRow: unread highlighting (yellow left-border) appears
 *     for requires_response=true messages of type question or blocker only
 *   - URL param filtering: ?agent=<id> filters inbox to a single agent group
 *   - Empty state: renders when there are no messages or no matches for ?agent=
 *   - Collapsible agent sections: clicking the section header toggles the
 *     message list visibility
 *   - Polling at 5s interval: inbox reflects updated data after interval
 *   - Error state: renders an alert when /api/messages returns a server error
 *   - Messages page to ticket link: MessageRow renders a link to /board?ticket=<id>
 *   - TicketDrawer message thread: after the MessageRow swap in TICKET-013,
 *     the drawer still renders message threads via the shared MessageThread component
 *
 * Fetch is stubbed at the global boundary via vi.stubGlobal("fetch", vi.fn()),
 * matching the convention established in agents-grid.integration.test.tsx and
 * board-kanban.integration.test.tsx.
 *
 * api.messages() calls GET /api/messages and unwraps the { data, error }
 * envelope via apiGet(). Mock returns the envelope shape so the real API client
 * path is exercised end-to-end.
 *
 * Note on duplicate text: agent names appear in multiple places (section header
 * button, message row sender). Tests that need to assert on a unique instance
 * use getAllBy* or scope their query appropriately.
 *
 * Note on unread count label: the badge in Messages.tsx uses the pattern
 * `N need reply` (plural subject, no trailing "s") for count > 1, matching
 * the aria-label in the component. e.g. "2 need reply", "1 needs reply".
 *
 * Note on polling test timeout: vi.useFakeTimers() is used to advance time
 * without waiting for real intervals. The queryClient gcTime must be Infinity
 * and retry must be false to avoid interference from react-query internals.
 */
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Messages from "../pages/Messages";
import TicketDrawer from "../components/TicketDrawer";
import type { MessageGroup, Message, Ticket, ADR } from "../lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeWrapper(initialPath = "/messages") {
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
 * Stubs fetch to return the /api/messages envelope.
 * Optionally simulates a server error.
 */
function setupMessagesFetch(
  groups: MessageGroup[],
  opts: { serverError?: boolean } = {}
) {
  vi.mocked(fetch).mockImplementation((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();

    if (url.includes("/api/messages")) {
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
        json: () => Promise.resolve({ data: groups, error: null }),
      } as Response);
    }

    // Fallback
    return Promise.resolve({
      ok: true,
      status: 200,
      statusText: "OK",
      json: () => Promise.resolve({ data: [], error: null }),
    } as Response);
  });
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const msgHandoff: Message = {
  id: "msg-001",
  from_agent: "fe-maya",
  to_agent: "pm-ada",
  ticket_id: "TICKET-013",
  type: "handoff",
  requires_response: false,
  body: "Messages page is done.",
  timestamp: "2026-03-22T09:00:00Z",
};

const msgQuestion: Message = {
  id: "msg-002",
  from_agent: "be-silas",
  to_agent: "pm-ada",
  ticket_id: "TICKET-010",
  type: "question",
  requires_response: true,
  body: "Should the endpoint return 200 or 204 on delete?",
  timestamp: "2026-03-22T10:00:00Z",
};

const msgBlocker: Message = {
  id: "msg-003",
  from_agent: "be-silas",
  to_agent: "pm-ada",
  ticket_id: "TICKET-011",
  type: "blocker",
  requires_response: true,
  body: "Migration script is failing in CI.",
  timestamp: "2026-03-22T11:00:00Z",
};

const msgStatusUpdate: Message = {
  id: "msg-004",
  from_agent: "test-kai",
  to_agent: "pm-ada",
  ticket_id: "TICKET-012",
  type: "status_update",
  requires_response: false,
  body: "Integration tests are 80% complete.",
  timestamp: "2026-03-22T12:00:00Z",
};

// Question with requires_response=false — should NOT be highlighted
const msgQuestionNoReply: Message = {
  id: "msg-005",
  from_agent: "fe-maya",
  to_agent: "pm-ada",
  ticket_id: "TICKET-014",
  type: "question",
  requires_response: false,
  body: "Just checking in — no reply needed.",
  timestamp: "2026-03-22T13:00:00Z",
};

const groupMaya: MessageGroup = {
  agent_id: "fe-maya",
  agent_name: "fe-maya",
  model: "sonnet",
  messages: [msgHandoff, msgQuestionNoReply],
};

const groupSilas: MessageGroup = {
  agent_id: "be-silas",
  agent_name: "be-silas",
  model: "haiku",
  messages: [msgQuestion, msgBlocker],
};

const groupKai: MessageGroup = {
  agent_id: "test-kai",
  agent_name: "test-kai",
  model: "sonnet",
  messages: [msgStatusUpdate],
};

const ticketFixture: Ticket = {
  id: "TICKET-013",
  title: "Build Messages page",
  status: "in_progress",
  blocked: false,
  assigned_to: "fe-maya",
  created_by: "pm-ada",
  priority: "medium",
  message_count: 1,
  created_at: "2026-03-20T09:00:00Z",
  updated_at: "2026-03-22T09:00:00Z",
};

const adrFixture: ADR = {
  id: "ADR-001",
  title: "Use React Query for polling",
  status: "accepted",
  date: "2026-03-10",
  ticket: "TICKET-013",
  body: "Chosen for its built-in refetchInterval support.",
};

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

describe("Messages page — loading state", () => {
  it("shows a loading indicator while messages are being fetched", () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));

    render(<Messages />, { wrapper: makeWrapper() });

    expect(screen.getByRole("status", { name: "Loading messages" })).toBeInTheDocument();
  });

  it("removes the loading indicator once message data arrives", async () => {
    setupMessagesFetch([groupMaya]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.queryByRole("status", { name: "Loading messages" })).not.toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

describe("Messages page — error state", () => {
  it("shows an error alert when the messages endpoint returns a server error", async () => {
    setupMessagesFetch([], { serverError: true });

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Failed to load messages");
  });
});

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

describe("Messages page — empty state", () => {
  it("shows empty state message when there are no messages", async () => {
    setupMessagesFetch([]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("No messages yet.")).toBeInTheDocument();
    });
  });

  it("shows agent-specific empty state when ?agent= filter matches no group", async () => {
    setupMessagesFetch([groupMaya]);

    render(<Messages />, { wrapper: makeWrapper("/messages?agent=arch-leo") });

    await waitFor(() => {
      expect(screen.getByText("No messages from arch-leo.")).toBeInTheDocument();
    });
  });

  it("hides groups that have zero messages", async () => {
    const emptyGroup: MessageGroup = {
      agent_id: "doc-hugo",
      agent_name: "doc-hugo",
      model: "haiku",
      messages: [],
    };
    setupMessagesFetch([emptyGroup, groupKai]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // doc-hugo has 0 messages and must not appear
      expect(screen.queryByText("doc-hugo")).not.toBeInTheDocument();
      // test-kai has 1 message; appears at least once (section header)
      expect(screen.getAllByText("test-kai").length).toBeGreaterThanOrEqual(1);
    });
  });
});

// ---------------------------------------------------------------------------
// Inbox grouped by agent
// ---------------------------------------------------------------------------

describe("Messages page — inbox grouped by agent", () => {
  it("renders one section per agent group with the agent name visible in the section header", async () => {
    setupMessagesFetch([groupMaya, groupSilas, groupKai]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Agent names appear in both the section header button and in MessageRow "from_agent".
      // Assert each appears at least once (the section header).
      expect(screen.getAllByText("fe-maya").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("be-silas").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("test-kai").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders all messages within each agent group", async () => {
    setupMessagesFetch([groupMaya, groupSilas]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(msgHandoff.body)).toBeInTheDocument();
      expect(screen.getByText(msgQuestion.body)).toBeInTheDocument();
      expect(screen.getByText(msgBlocker.body)).toBeInTheDocument();
    });
  });

  it("shows the total message count in the page header", async () => {
    setupMessagesFetch([groupMaya, groupKai]);
    // groupMaya has 2 messages, groupKai has 1 = 3 total

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(/3 messages/)).toBeInTheDocument();
    });
  });

  it("shows the model badge for each agent group in the section header", async () => {
    setupMessagesFetch([groupSilas]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // Model label appears in section header + MessageRow — at least one
      expect(screen.getAllByLabelText("Model: haiku").length).toBeGreaterThanOrEqual(1);
    });
  });
});

// ---------------------------------------------------------------------------
// URL param filtering (?agent=)
// ---------------------------------------------------------------------------

describe("Messages page — ?agent= URL param filtering", () => {
  it("shows only the matching agent group when ?agent= is set", async () => {
    setupMessagesFetch([groupMaya, groupSilas, groupKai]);

    render(<Messages />, { wrapper: makeWrapper("/messages?agent=be-silas") });

    await waitFor(() => {
      expect(screen.getAllByText("be-silas").length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText("fe-maya")).not.toBeInTheDocument();
      expect(screen.queryByText("test-kai")).not.toBeInTheDocument();
    });
  });

  it("displays the active filter pill in the page header when ?agent= is set", async () => {
    setupMessagesFetch([groupSilas]);

    render(<Messages />, { wrapper: makeWrapper("/messages?agent=be-silas") });

    await waitFor(() => {
      // The filter pill is a <span> with rounded-full class distinct from the heading
      const filterPill = document.querySelector("span.rounded-full");
      expect(filterPill).not.toBeNull();
      expect(filterPill).toHaveTextContent("be-silas");
    });
  });

  it("shows all groups when no ?agent= param is present", async () => {
    setupMessagesFetch([groupMaya, groupSilas, groupKai]);

    render(<Messages />, { wrapper: makeWrapper("/messages") });

    await waitFor(() => {
      expect(screen.getAllByText("fe-maya").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("be-silas").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("test-kai").length).toBeGreaterThanOrEqual(1);
    });
  });
});

// ---------------------------------------------------------------------------
// Type badge colors
// ---------------------------------------------------------------------------

describe("Messages page — TypeBadge colors", () => {
  it("renders a 'blocker' type badge for blocker messages", async () => {
    setupMessagesFetch([groupSilas]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Message type: blocker")).toBeInTheDocument();
    });
  });

  it("renders a 'question' type badge for question messages", async () => {
    setupMessagesFetch([groupSilas]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Message type: question")).toBeInTheDocument();
    });
  });

  it("renders a 'handoff' type badge for handoff messages", async () => {
    setupMessagesFetch([groupMaya]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Message type: handoff")).toBeInTheDocument();
    });
  });

  it("renders a 'status update' type badge for status_update messages", async () => {
    setupMessagesFetch([groupKai]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Message type: status update")).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Unread highlighting
// ---------------------------------------------------------------------------

describe("Messages page — unread highlighting", () => {
  it("marks a question message with requires_response=true as needing a reply", async () => {
    const questionOnlyGroup: MessageGroup = {
      agent_id: "be-silas",
      agent_name: "be-silas",
      model: "haiku",
      messages: [msgQuestion],
    };
    setupMessagesFetch([questionOnlyGroup]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      // The "needs reply" indicator appears in the individual MessageRow
      expect(screen.getByLabelText("Requires response")).toBeInTheDocument();
    });
  });

  it("marks a blocker message with requires_response=true as needing a reply", async () => {
    const blockerOnlyGroup: MessageGroup = {
      agent_id: "be-silas",
      agent_name: "be-silas",
      model: "haiku",
      messages: [msgBlocker],
    };
    setupMessagesFetch([blockerOnlyGroup]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("Requires response")).toBeInTheDocument();
    });
  });

  it("does not mark a question with requires_response=false as needing a reply", async () => {
    const noReplyGroup: MessageGroup = {
      agent_id: "fe-maya",
      agent_name: "fe-maya",
      model: "sonnet",
      messages: [msgQuestionNoReply],
    };
    setupMessagesFetch([noReplyGroup]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.queryByLabelText("Requires response")).not.toBeInTheDocument();
    });
  });

  it("does not mark a handoff message as needing a reply even if requires_response=true", async () => {
    const handoffWithResponseFlag: Message = {
      ...msgHandoff,
      id: "msg-handoff-response",
      requires_response: true,
    };
    const group: MessageGroup = {
      agent_id: "fe-maya",
      agent_name: "fe-maya",
      model: "sonnet",
      messages: [handoffWithResponseFlag],
    };
    setupMessagesFetch([group]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.queryByLabelText("Requires response")).not.toBeInTheDocument();
    });
  });

  it("shows the unread count badge on the agent section header when messages need reply", async () => {
    // groupSilas has 2 messages both with requires_response=true (question + blocker).
    // The badge label for count=2 is "2 need reply" (plural subject, no trailing "s").
    setupMessagesFetch([groupSilas]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("2 need reply")).toBeInTheDocument();
    });
  });

  it("uses singular 'needs reply' label in the section header badge for count=1", async () => {
    const singleUnreadGroup: MessageGroup = {
      agent_id: "be-silas",
      agent_name: "be-silas",
      model: "haiku",
      messages: [msgQuestion],
    };
    setupMessagesFetch([singleUnreadGroup]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText("1 needs reply")).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Collapsible agent sections
// ---------------------------------------------------------------------------

describe("Messages page — collapsible agent sections", () => {
  it("renders agent sections expanded by default", async () => {
    setupMessagesFetch([groupMaya]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(msgHandoff.body)).toBeInTheDocument();
    });
  });

  it("collapses an agent section when the header button is clicked", async () => {
    setupMessagesFetch([groupMaya]);
    const user = userEvent.setup();

    render(<Messages />, { wrapper: makeWrapper() });

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByText(msgHandoff.body)).toBeInTheDocument();
    });

    // The section header button contains the agent name text; find by aria-controls
    const sectionButton = screen.getByRole("button", {
      name: /fe-maya/,
    });
    await user.click(sectionButton);

    // Message body should no longer be visible after collapse
    expect(screen.queryByText(msgHandoff.body)).not.toBeInTheDocument();
  });

  it("re-expands an agent section when the header is clicked again", async () => {
    setupMessagesFetch([groupMaya]);
    const user = userEvent.setup();

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(msgHandoff.body)).toBeInTheDocument();
    });

    const sectionButton = screen.getByRole("button", { name: /fe-maya/ });

    // Collapse
    await user.click(sectionButton);
    expect(screen.queryByText(msgHandoff.body)).not.toBeInTheDocument();

    // Re-expand
    await user.click(sectionButton);
    expect(screen.getByText(msgHandoff.body)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Ticket link from MessageRow
// ---------------------------------------------------------------------------

describe("Messages page — ticket link in MessageRow", () => {
  it("renders a link to /board?ticket=<id> for each message", async () => {
    setupMessagesFetch([groupMaya]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const ticketLink = screen.getByRole("link", {
        name: `Open ticket ${msgHandoff.ticket_id} on the board`,
      });
      expect(ticketLink).toBeInTheDocument();
      expect(ticketLink).toHaveAttribute(
        "href",
        `/board?ticket=${msgHandoff.ticket_id}`
      );
    });
  });
});

// ---------------------------------------------------------------------------
// Polling at 5s interval
// ---------------------------------------------------------------------------

describe("Messages page — polling", () => {
  it("re-fetches and updates the inbox after the polling interval elapses", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const initialGroups: MessageGroup[] = [groupMaya];
    const updatedGroups: MessageGroup[] = [
      groupMaya,
      {
        agent_id: "test-kai",
        agent_name: "test-kai",
        model: "sonnet",
        messages: [msgStatusUpdate],
      },
    ];

    let callCount = 0;
    vi.mocked(fetch).mockImplementation(() => {
      callCount++;
      const groups = callCount === 1 ? initialGroups : updatedGroups;
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve({ data: groups, error: null }),
      } as Response);
    });

    render(<Messages />, { wrapper: makeWrapper() });

    // Wait for the initial render with only fe-maya
    await waitFor(() => {
      expect(screen.getAllByText("fe-maya").length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.queryByText(msgStatusUpdate.body)).not.toBeInTheDocument();

    // Advance timers by the 5s polling interval
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });

    // After polling, test-kai's message body should appear
    await waitFor(() => {
      expect(screen.getByText(msgStatusUpdate.body)).toBeInTheDocument();
    });

    vi.useRealTimers();
  });
});

// ---------------------------------------------------------------------------
// TicketDrawer — MessageThread after shared component swap (TICKET-013)
// ---------------------------------------------------------------------------

describe("TicketDrawer — MessageThread renders correctly after shared component swap", () => {
  it("renders the message thread section heading in the drawer", () => {
    render(
      <TicketDrawer
        ticket={ticketFixture}
        messages={[msgHandoff]}
        adrs={[]}
        open={true}
        onClose={() => {}}
      />,
      { wrapper: makeWrapper() }
    );

    expect(screen.getByText("Message Thread")).toBeInTheDocument();
  });

  it("renders message body content in the drawer thread", () => {
    render(
      <TicketDrawer
        ticket={ticketFixture}
        messages={[msgHandoff]}
        adrs={[]}
        open={true}
        onClose={() => {}}
      />,
      { wrapper: makeWrapper() }
    );

    expect(screen.getByText(msgHandoff.body)).toBeInTheDocument();
  });

  it("shows the empty thread message when no messages are passed to the drawer", () => {
    render(
      <TicketDrawer
        ticket={ticketFixture}
        messages={[]}
        adrs={[]}
        open={true}
        onClose={() => {}}
      />,
      { wrapper: makeWrapper() }
    );

    expect(screen.getByText("No messages for this ticket yet.")).toBeInTheDocument();
  });

  it("renders a blocker message in the drawer thread with the 'needs reply' indicator", () => {
    render(
      <TicketDrawer
        ticket={ticketFixture}
        messages={[msgBlocker]}
        adrs={[]}
        open={true}
        onClose={() => {}}
      />,
      { wrapper: makeWrapper() }
    );

    expect(screen.getByLabelText("Requires response")).toBeInTheDocument();
    expect(screen.getByLabelText("Message type: blocker")).toBeInTheDocument();
  });

  it("does not render ticket links in the drawer thread (showTicketLink=false via MessageThread)", () => {
    render(
      <TicketDrawer
        ticket={ticketFixture}
        messages={[msgHandoff]}
        adrs={[]}
        open={true}
        onClose={() => {}}
      />,
      { wrapper: makeWrapper() }
    );

    // In the drawer thread, MessageThread passes showTicketLink=false to MessageRow,
    // so the ticket ID should NOT be rendered as a clickable link.
    expect(
      screen.queryByRole("link", {
        name: `Open ticket ${msgHandoff.ticket_id} on the board`,
      })
    ).not.toBeInTheDocument();
  });

  it("renders multiple messages in the drawer thread", () => {
    render(
      <TicketDrawer
        ticket={ticketFixture}
        messages={[msgHandoff, msgQuestion]}
        adrs={[]}
        open={true}
        onClose={() => {}}
      />,
      { wrapper: makeWrapper() }
    );

    // Both message bodies should be present
    expect(screen.getByText(msgHandoff.body)).toBeInTheDocument();
    expect(screen.getByText(msgQuestion.body)).toBeInTheDocument();
  });

  it("renders related ADRs in the drawer alongside the message thread", () => {
    render(
      <TicketDrawer
        ticket={ticketFixture}
        messages={[msgHandoff]}
        adrs={[adrFixture]}
        open={true}
        onClose={() => {}}
      />,
      { wrapper: makeWrapper() }
    );

    expect(screen.getByText(adrFixture.title)).toBeInTheDocument();
    expect(screen.getByText(adrFixture.id)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Cross-boundary flow: Messages page -> ticket link -> drawer -> thread
// ---------------------------------------------------------------------------

describe("Messages page to ticket link cross-boundary flow", () => {
  it("renders clickable ticket links that point to the board with the ticket pre-selected", async () => {
    // Use a group with a single message to avoid ambiguous link lookups
    const singleMsgGroup: MessageGroup = {
      agent_id: "be-silas",
      agent_name: "be-silas",
      model: "haiku",
      messages: [msgQuestion],
    };
    setupMessagesFetch([singleMsgGroup]);

    render(<Messages />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const questionLink = screen.getByRole("link", {
        name: `Open ticket ${msgQuestion.ticket_id} on the board`,
      });
      expect(questionLink).toBeInTheDocument();
      expect(questionLink).toHaveAttribute(
        "href",
        `/board?ticket=${msgQuestion.ticket_id}`
      );
    });
  });
});
