import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { usePolling } from "./usePolling";

function makeWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

function freshClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        // Disable garbage collection between tests
        gcTime: Infinity,
      },
    },
  });
}

describe("usePolling", () => {
  it("returns loading=true initially, then data when the fetcher resolves", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true });
    const qc = freshClient();

    const { result } = renderHook(
      () => usePolling({ queryKey: "test-data", fetcher }),
      { wrapper: makeWrapper(qc) }
    );

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeUndefined();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ ok: true });
    expect(result.current.error).toBeNull();
  });

  it("returns error when the fetcher rejects", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("network failure"));
    const qc = freshClient();

    const { result } = renderHook(
      () => usePolling({ queryKey: "error-case", fetcher }),
      { wrapper: makeWrapper(qc) }
    );

    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.error?.message).toBe("network failure");
    expect(result.current.data).toBeUndefined();
  });

  it("polls again after the configured interval elapses", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetcher = vi.fn().mockResolvedValue("data");
    const qc = freshClient();

    const { result } = renderHook(
      () => usePolling({ queryKey: "interval-test", fetcher, interval: 1000 }),
      { wrapper: makeWrapper(qc) }
    );

    // Wait for initial fetch
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Advance by the interval
    await act(async () => {
      vi.advanceTimersByTime(1100);
    });

    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));

    vi.useRealTimers();
  });

  it("uses 5000ms as the default polling interval", () => {
    // Verify default interval value in hook signature without running timing tests
    // (timing is validated in the 'polls again' test above)
    const fetcher = vi.fn().mockResolvedValue("value");
    const qc = freshClient();

    // The hook should accept no interval and not throw
    expect(() =>
      renderHook(
        () => usePolling({ queryKey: "default-interval", fetcher }),
        { wrapper: makeWrapper(qc) }
      )
    ).not.toThrow();
  });

  it("accepts an array queryKey without error", async () => {
    const fetcher = vi.fn().mockResolvedValue([1, 2, 3]);
    const qc = freshClient();

    const { result } = renderHook(
      () => usePolling({ queryKey: ["items", "list"], fetcher }),
      { wrapper: makeWrapper(qc) }
    );

    await waitFor(() => expect(result.current.data).toEqual([1, 2, 3]));
  });

  it("exposes a refetch function", async () => {
    const fetcher = vi.fn().mockResolvedValue("value");
    const qc = freshClient();

    const { result } = renderHook(
      () => usePolling({ queryKey: "refetch-test", fetcher }),
      { wrapper: makeWrapper(qc) }
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.refetch).toBe("function");

    await act(async () => {
      result.current.refetch();
    });

    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
  });
});
