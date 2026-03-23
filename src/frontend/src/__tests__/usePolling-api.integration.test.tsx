/**
 * usePolling + API client integration tests.
 *
 * These tests cross the boundary between the usePolling hook and the api
 * client module. fetch is mocked at the network boundary so we can control
 * responses, but the hook and api functions are exercised together — no
 * individual mocking of either layer.
 */
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { usePolling } from "../hooks/usePolling";
import { api, ApiError } from "../lib/api";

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
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function mockFetchSuccess(body: unknown) {
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    status: 200,
    statusText: "OK",
    json: () => Promise.resolve({ data: body, error: null }),
  } as Response);
}

function mockFetchError(status: number, statusText: string) {
  vi.mocked(fetch).mockResolvedValue({
    ok: false,
    status,
    statusText,
    json: () => Promise.resolve({ error: statusText }),
  } as Response);
}

describe("usePolling wired to api.agents()", () => {
  it("returns agent list data when api.agents() resolves successfully", async () => {
    const agentPayload = [
      {
        id: "fe-maya",
        name: "fe-maya",
        description: "Frontend builder",
        model: "sonnet",
        status: "active",
        ticket: "TICKET-007",
        last_run: "2026-03-22T10:00:00Z",
        inbox_count: 2,
        started_at: "2026-03-22T09:00:00Z",
        updated_at: "2026-03-22T10:00:00Z",
      },
    ];
    mockFetchSuccess(agentPayload);

    const { result } = renderHook(
      () => usePolling({ queryKey: "agents", fetcher: api.agents, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(agentPayload);
    expect(result.current.error).toBeNull();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/agents"),
      expect.any(Object)
    );
  });

  it("exposes an ApiError through the error state when the agents endpoint returns 500", async () => {
    mockFetchError(500, "Internal Server Error");

    const { result } = renderHook(
      () => usePolling({ queryKey: "agents-error", fetcher: api.agents, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(500);
    expect(result.current.data).toBeUndefined();
  });
});

describe("usePolling wired to api.tickets()", () => {
  it("returns ticket list data when api.tickets() resolves successfully", async () => {
    const ticketPayload = [
      {
        id: "TICKET-007",
        title: "Frontend Scaffold",
        status: "done",
        blocked: false,
        assigned_to: "fe-maya",
        created_by: "pm-ada",
        priority: "high",
        message_count: 4,
        created_at: "2026-03-01T09:00:00Z",
        updated_at: "2026-03-22T10:00:00Z",
      },
    ];
    mockFetchSuccess(ticketPayload);

    const { result } = renderHook(
      () => usePolling({ queryKey: "tickets", fetcher: api.tickets, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(ticketPayload);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/tickets"),
      expect.any(Object)
    );
  });
});

describe("usePolling wired to api.overview()", () => {
  it("returns overview data when api.overview() resolves successfully", async () => {
    const overviewPayload = {
      agents: {
        total: 5,
        running: 2,
        idle: 3,
      },
      tickets: {
        per_status: {
          backlog: 1,
          sprint: 2,
          in_progress: 1,
          review: 0,
          done: 4,
        },
        blocked: 1,
      },
      messages: {
        unread: 3,
      },
      proposals: {
        pending_human: 0,
      },
    };
    mockFetchSuccess(overviewPayload);

    const { result } = renderHook(
      () => usePolling({ queryKey: "overview", fetcher: api.overview, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(overviewPayload);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/overview"),
      expect.any(Object)
    );
  });

  it("surfaces loading=true before the overview fetch resolves", () => {
    // Hold fetch in-flight by never resolving
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(
      () => usePolling({ queryKey: "overview-loading", fetcher: api.overview, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });
});

describe("usePolling wired to api.messages()", () => {
  it("returns message list data when api.messages() resolves successfully", async () => {
    const messagePayload = [
      {
        id: "msg-001",
        from_agent: "fe-maya",
        to_agent: "pm-ada",
        ticket_id: "TICKET-007",
        type: "handoff",
        requires_response: false,
        body: "Done.",
        timestamp: "2026-03-22T10:00:00Z",
      },
    ];
    mockFetchSuccess(messagePayload);

    const { result } = renderHook(
      () => usePolling({ queryKey: "messages", fetcher: api.messages, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(messagePayload);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/messages"),
      expect.any(Object)
    );
  });
});

describe("usePolling wired to api.adrs()", () => {
  it("returns ADR list data when api.adrs() resolves successfully", async () => {
    const adrPayload = [
      {
        id: "ADR-001",
        title: "Use React Router",
        status: "accepted",
        date: "2026-03-01",
        ticket: null,
        body: "We chose React Router for routing.",
      },
    ];
    mockFetchSuccess(adrPayload);

    const { result } = renderHook(
      () => usePolling({ queryKey: "adrs", fetcher: api.adrs, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data).toEqual(adrPayload);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/adrs"),
      expect.any(Object)
    );
  });
});

describe("usePolling wired to api — error propagation", () => {
  it("exposes an ApiError with status 404 when the endpoint returns not found", async () => {
    mockFetchError(404, "Not Found");

    const { result } = renderHook(
      () => usePolling({ queryKey: "tickets-404", fetcher: api.tickets, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(404);
  });

  it("refetch re-calls the api function and updates data", async () => {
    mockFetchSuccess([{ id: "TICKET-001" }]);

    const { result } = renderHook(
      () => usePolling({ queryKey: "tickets-refetch", fetcher: api.tickets, interval: 60000 }),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetch).toHaveBeenCalledTimes(1);

    mockFetchSuccess([{ id: "TICKET-001" }, { id: "TICKET-002" }]);

    result.current.refetch();

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });
});
