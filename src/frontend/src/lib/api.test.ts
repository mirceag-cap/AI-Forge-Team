import { get, post, put, del, ApiError, api } from "./api";

describe("api client — request helpers", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockFetch(body: unknown, status = 200) {
    vi.mocked(fetch).mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      statusText: status === 200 ? "OK" : "Error",
      json: () => Promise.resolve(body),
    } as Response);
  }

  it("get() fetches the given path and returns parsed JSON", async () => {
    mockFetch({ hello: "world" });
    const result = await get<{ hello: string }>("/api/test");
    expect(result).toEqual({ hello: "world" });
    expect(fetch).toHaveBeenCalledWith("/api/test", expect.objectContaining({ method: "GET" }));
  });

  it("post() sends JSON body and returns parsed response", async () => {
    mockFetch({ created: true });
    const result = await post<{ created: boolean }>("/api/items", { name: "x" });
    expect(result).toEqual({ created: true });
    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect((init as RequestInit).method).toBe("POST");
    expect((init as RequestInit).body).toBe(JSON.stringify({ name: "x" }));
  });

  it("put() sends JSON body with PUT method", async () => {
    mockFetch({ updated: true });
    await put("/api/items/1", { name: "y" });
    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect((init as RequestInit).method).toBe("PUT");
  });

  it("del() sends DELETE request", async () => {
    mockFetch({});
    await del("/api/items/1");
    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect((init as RequestInit).method).toBe("DELETE");
  });

  it("throws ApiError when the response is not ok", async () => {
    mockFetch({ message: "not found" }, 404);
    await expect(get("/api/missing")).rejects.toBeInstanceOf(ApiError);
  });

  it("ApiError contains status and statusText", async () => {
    mockFetch({ message: "server error" }, 500);
    try {
      await get("/api/broken");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(500);
    }
  });
});

describe("api client — named endpoints", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockFetch(body: unknown) {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: () => Promise.resolve(body),
    } as Response);
  }

  it("api.agents() calls /api/agents", async () => {
    mockFetch([]);
    await api.agents();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/api/agents"), expect.any(Object));
  });

  it("api.tickets() calls /api/tickets", async () => {
    mockFetch([]);
    await api.tickets();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/api/tickets"), expect.any(Object));
  });

  it("api.ticket(id) calls /api/tickets/:id", async () => {
    mockFetch({ id: "TICKET-007" });
    await api.ticket("TICKET-007");
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/tickets/TICKET-007"),
      expect.any(Object)
    );
  });

  it("api.overview() calls /api/overview", async () => {
    mockFetch({});
    await api.overview();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/api/overview"), expect.any(Object));
  });
});
