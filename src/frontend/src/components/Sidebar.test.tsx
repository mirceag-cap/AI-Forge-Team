import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import Sidebar from "./Sidebar";

function makeWrapper(initialPath = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(MemoryRouter, { initialEntries: [initialPath] }, children)
    );
  };
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function mockOverviewSuccess(overrides: Partial<{
  unread: number;
  blocked: number;
  pendingProposals: number;
}> = {}) {
  const { unread = 0, blocked = 0, pendingProposals = 0 } = overrides;
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    status: 200,
    statusText: "OK",
    json: () =>
      Promise.resolve({
        data: {
          agents: { total: 0, running: 0, idle: 0 },
          tickets: {
            per_status: { backlog: 0, sprint: 0, in_progress: 0, review: 0, done: 0 },
            blocked,
          },
          messages: { unread },
          proposals: { pending_human: pendingProposals },
        },
        error: null,
      }),
  } as Response);
}

describe("Sidebar — structure and accessibility", () => {
  it("renders a nav landmark with label 'Main navigation'", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper() });
    expect(
      screen.getByRole("navigation", { name: /main navigation/i })
    ).toBeInTheDocument();
  });

  it("renders all six nav items: Overview, Agents, Board, Messages, ADRs, Process", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper() });
    expect(screen.getByRole("link", { name: /overview/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /agents/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /board/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /messages/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /adrs/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /process/i })).toBeInTheDocument();
  });

  it("all nav links are keyboard-focusable anchor elements", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper() });
    const links = screen.getAllByRole("link");
    expect(links.length).toBe(6);
    links.forEach((link) => {
      expect(link.tagName).toBe("A");
    });
  });

  it("active route Overview link has bg-accent class at '/'", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper("/") });
    const overviewLink = screen.getByRole("link", { name: /overview/i });
    expect(overviewLink.className).toMatch(/bg-accent/);
  });

  it("active Overview link has aria-current='page'", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper("/") });
    const overviewLink = screen.getByRole("link", { name: /overview/i });
    expect(overviewLink).toHaveAttribute("aria-current", "page");
  });

  it("inactive links do not have aria-current attribute", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper("/") });
    const agentsLink = screen.getByRole("link", { name: /agents/i });
    expect(agentsLink).not.toHaveAttribute("aria-current");
  });

  it("renders the AI Forge brand label", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper() });
    expect(screen.getByText("AI Forge")).toBeInTheDocument();
  });
});

describe("Sidebar — live badges", () => {
  it("shows unread message count badge when messages.unread > 0", async () => {
    mockOverviewSuccess({ unread: 3 });
    render(<Sidebar />, { wrapper: makeWrapper() });
    await waitFor(() => {
      expect(screen.getByLabelText(/3 unread messages/i)).toBeInTheDocument();
    });
  });

  it("shows blocked ticket badge when tickets.blocked > 0", async () => {
    mockOverviewSuccess({ blocked: 2 });
    render(<Sidebar />, { wrapper: makeWrapper() });
    await waitFor(() => {
      expect(screen.getByLabelText(/2 blocked tickets/i)).toBeInTheDocument();
    });
  });

  it("shows pending proposal badge when proposals in review > 0", async () => {
    mockOverviewSuccess({ pendingProposals: 4 });
    render(<Sidebar />, { wrapper: makeWrapper() });
    await waitFor(() => {
      expect(
        screen.getByLabelText(/4 pending proposals/i)
      ).toBeInTheDocument();
    });
  });

  it("does not render badge when count is 0", async () => {
    mockOverviewSuccess({ unread: 0, blocked: 0, pendingProposals: 0 });
    render(<Sidebar />, { wrapper: makeWrapper() });
    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    expect(
      screen.queryByLabelText(/unread messages/i)
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/blocked tickets/i)).not.toBeInTheDocument();
  });

  it("caps badge display at 99+ when count exceeds 99", async () => {
    mockOverviewSuccess({ unread: 150 });
    render(<Sidebar />, { wrapper: makeWrapper() });
    await waitFor(() => {
      expect(screen.getByText("99+")).toBeInTheDocument();
    });
  });
});

describe("Sidebar — icon labels for screen readers", () => {
  it("each nav item is accessible by name via screen reader", () => {
    mockOverviewSuccess();
    render(<Sidebar />, { wrapper: makeWrapper() });
    // Links are accessible by name even when visual labels are hidden at breakpoints
    expect(screen.getByRole("link", { name: /overview/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /agents/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /board/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /messages/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /adrs/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /process/i })).toBeInTheDocument();
  });
});
