import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Home from "./Home";
import Agents from "./Agents";
import Board from "./Board";
import Messages from "./Messages";
import ADRs from "./ADRs";
import Process from "./Process";

// Stub fetch to return empty arrays for pages that poll APIs.
function stubFetch(data: unknown = []) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: () => Promise.resolve(data),
    } as Response)
  );
}

function withProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("Page placeholder components", () => {
  it("Home renders a heading with text 'Overview'", () => {
    // Home now renders the Overview page which polls /api/overview — needs providers + fetch stub
    stubFetch({
      data: {
        agents: { total: 0, running: 0, idle: 0 },
        tickets: {
          per_status: { backlog: 0, sprint: 0, in_progress: 0, review: 0, done: 0 },
          blocked: 0,
        },
        messages: { unread: 0 },
        proposals: { pending_human: 0 },
      },
      error: null,
    });
    render(withProviders(<Home />));
    expect(screen.getByRole("heading", { name: /overview/i })).toBeInTheDocument();
  });

  it("Agents renders a heading with text 'Agents'", () => {
    stubFetch([]);
    render(withProviders(<Agents />));
    expect(screen.getByRole("heading", { name: /agents/i })).toBeInTheDocument();
  });

  it("Board renders a heading with text 'Board'", async () => {
    stubFetch([]);
    render(withProviders(<Board />));
    // Board shows a loading skeleton initially; wait for data to resolve
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /board/i })).toBeInTheDocument();
    });
  });

  it("Messages renders a heading with text 'Messages'", () => {
    // Messages uses useSearchParams which requires a Router context
    stubFetch({ data: [], error: null });
    render(withProviders(<Messages />));
    expect(screen.getByRole("heading", { name: /messages/i })).toBeInTheDocument();
  });

  it("ADRs renders a heading with text 'ADRs'", () => {
    // ADRs polls /api/adrs — stub fetch and wrap with providers
    stubFetch({ data: [], error: null });
    render(withProviders(<ADRs />));
    expect(screen.getByRole("heading", { name: /adrs/i })).toBeInTheDocument();
  });

  it("Process renders a heading with text 'Process'", () => {
    // Process polls /api/process — stub fetch and wrap with providers
    stubFetch({ data: [], error: null });
    render(withProviders(<Process />));
    expect(screen.getByRole("heading", { name: /process/i })).toBeInTheDocument();
  });

  it("each page uses a <main> landmark", () => {
    stubFetch({
      data: {
        agents: { total: 0, running: 0, idle: 0 },
        tickets: {
          per_status: { backlog: 0, sprint: 0, in_progress: 0, review: 0, done: 0 },
          blocked: 0,
        },
        messages: { unread: 0 },
        proposals: { pending_human: 0 },
      },
      error: null,
    });
    const { container: home } = render(withProviders(<Home />));
    expect(home.querySelector("main")).not.toBeNull();

    stubFetch([]);
    const { container: agents } = render(withProviders(<Agents />));
    expect(agents.querySelector("main")).not.toBeNull();
  });
});
