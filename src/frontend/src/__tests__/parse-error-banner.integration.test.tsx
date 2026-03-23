/**
 * ParseErrorBanner integration tests — TICKET-010b
 *
 * These tests cross the boundary between:
 * - ParseErrorBanner component ↔ api.errors() (typed API client)
 * - api.errors() ↔ usePolling hook (fetch mock at the network boundary)
 * - Banner dismissal ↔ sessionStorage (browser storage integration)
 *
 * fetch is stubbed at the global boundary so no real network calls are made.
 * The api.errors() function and usePolling hook are exercised as-is (no
 * internal mocking) — this validates the full wiring from component to fetch.
 *
 * NOTE: GET /api/errors backend is implemented in TICKET-009 and is not
 * live yet. All tests here mock fetch as specified by fe-maya's pre-work notes.
 *
 * SESSION_KEY = "forge-parse-error-banner-dismissed"
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ParseErrorBanner from "../components/ParseErrorBanner";
import type { ParseError } from "../lib/types";

const SESSION_KEY = "forge-parse-error-banner-dismissed";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(MemoryRouter, {}, children)
    );
  };
}

function stubErrorsFetch(errors: ParseError[]) {
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    status: 200,
    statusText: "OK",
    json: () => Promise.resolve(errors),
  } as Response);
}

function stubEmptyErrorsFetch() {
  stubErrorsFetch([]);
}

function stubErrorsFetchFailure(status = 500, statusText = "Internal Server Error") {
  vi.mocked(fetch).mockResolvedValue({
    ok: false,
    status,
    statusText,
    json: () => Promise.resolve({ error: statusText }),
  } as Response);
}

const SAMPLE_ERRORS: ParseError[] = [
  {
    id: "err-001",
    file_path: ".claude/board/tickets/TICKET-007.md",
    error_message: "Missing required field: id",
    detected_at: "2026-03-22T10:00:00Z",
  },
  {
    id: "err-002",
    file_path: ".claude/kb/fe-001.md",
    error_message: "Malformed frontmatter",
    detected_at: "2026-03-22T10:01:00Z",
  },
];

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  // Clear sessionStorage so dismissal state doesn't bleed between tests
  sessionStorage.removeItem(SESSION_KEY);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  sessionStorage.removeItem(SESSION_KEY);
});

// ---------------------------------------------------------------------------
// Banner visibility — driven by /api/errors response
// ---------------------------------------------------------------------------

describe("ParseErrorBanner — renders from /api/errors response", () => {
  it("shows the banner after api.errors() returns one or more parse errors", async () => {
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });

  it("displays the correct count of failed files in the banner summary", async () => {
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(/2 files failed to parse/i)).toBeInTheDocument();
    });
  });

  it("uses singular 'file' when exactly one parse error is returned", async () => {
    stubErrorsFetch([SAMPLE_ERRORS[0]]);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText(/1 file failed to parse/i)).toBeInTheDocument();
    });
  });

  it("does not render the banner when /api/errors returns an empty array", async () => {
    stubEmptyErrorsFetch();
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/errors"),
        expect.any(Object)
      );
    });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("does not render the banner before the /api/errors fetch resolves", () => {
    // Hold fetch in-flight
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("does not render the banner when /api/errors returns an error response", async () => {
    stubErrorsFetchFailure();
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    // After the failed fetch, no errors to display
    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("calls /api/errors endpoint (not /api/overview or any other endpoint)", async () => {
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/errors"),
        expect.any(Object)
      );
    });

    // Ensure it did not accidentally call /api/overview
    const calls = vi.mocked(fetch).mock.calls;
    for (const [url] of calls) {
      expect(url as string).not.toContain("/api/overview");
    }
  });

  it("banner has role='alert' and aria-live='polite' so screen readers announce it", async () => {
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      const alert = screen.getByRole("alert");
      expect(alert).toHaveAttribute("aria-live", "polite");
    });
  });
});

// ---------------------------------------------------------------------------
// Expandable detail list
// ---------------------------------------------------------------------------

describe("ParseErrorBanner — expandable error detail list", () => {
  it("detail list is hidden by default when the banner first appears", async () => {
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    expect(screen.queryByRole("list", { name: /parse error details/i })).not.toBeInTheDocument();
  });

  it("clicking 'Show details' reveals the list of individual parse errors", async () => {
    const user = userEvent.setup();
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /show details/i }));

    expect(screen.getByRole("list", { name: /parse error details/i })).toBeInTheDocument();
  });

  it("expanded detail list shows each error's file path", async () => {
    const user = userEvent.setup();
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /show details/i }));

    expect(
      screen.getByText(".claude/board/tickets/TICKET-007.md")
    ).toBeInTheDocument();
    expect(screen.getByText(".claude/kb/fe-001.md")).toBeInTheDocument();
  });

  it("expanded detail list shows each error's message", async () => {
    const user = userEvent.setup();
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /show details/i }));

    expect(screen.getByText(/missing required field: id/i)).toBeInTheDocument();
    expect(screen.getByText(/malformed frontmatter/i)).toBeInTheDocument();
  });

  it("shows detected_at timestamp for each error in the expanded list", async () => {
    const user = userEvent.setup();
    stubErrorsFetch([SAMPLE_ERRORS[0]]);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /show details/i }));

    expect(screen.getByText(/detected/i)).toBeInTheDocument();
  });

  it("clicking 'Hide details' collapses the detail list", async () => {
    const user = userEvent.setup();
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /show details/i }));
    expect(screen.getByRole("list", { name: /parse error details/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /hide details/i }));
    expect(screen.queryByRole("list", { name: /parse error details/i })).not.toBeInTheDocument();
  });

  it("the show/hide button has aria-expanded reflecting the current state", async () => {
    const user = userEvent.setup();
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    const toggleButton = screen.getByRole("button", { name: /show details/i });
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");

    await user.click(toggleButton);
    expect(screen.getByRole("button", { name: /hide details/i })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });
});

// ---------------------------------------------------------------------------
// Dismiss — sessionStorage integration
// ---------------------------------------------------------------------------

describe("ParseErrorBanner — dismiss writes to sessionStorage", () => {
  it("clicking the dismiss button removes the banner from the DOM", async () => {
    const user = userEvent.setup();
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /dismiss parse error banner/i }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("dismissing the banner sets the SESSION_KEY in sessionStorage", async () => {
    const user = userEvent.setup();
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /dismiss parse error banner/i }));

    expect(sessionStorage.getItem(SESSION_KEY)).toBe("true");
  });

  it("banner does not render on mount when SESSION_KEY is already set in sessionStorage", async () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/errors"),
        expect.any(Object)
      );
    });

    // Even though errors arrived, banner should stay hidden due to session dismissal
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("banner re-appears if SESSION_KEY is cleared and errors arrive again", async () => {
    // Simulate a fresh session (no dismissal in storage)
    sessionStorage.removeItem(SESSION_KEY);
    stubErrorsFetch(SAMPLE_ERRORS);
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// api.errors() integration with usePolling — wiring verification
// ---------------------------------------------------------------------------

describe("ParseErrorBanner — api.errors() wired to usePolling", () => {
  it("makes a GET request to /api/errors after mounting", async () => {
    stubEmptyErrorsFetch();
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/errors"),
        expect.objectContaining({ method: "GET" })
      );
    });
  });

  it("passes Content-Type: application/json header to the /api/errors request", async () => {
    stubEmptyErrorsFetch();
    render(<ParseErrorBanner />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/errors"),
        expect.objectContaining({
          headers: expect.objectContaining({
            "Content-Type": "application/json",
          }),
        })
      );
    });
  });
});
