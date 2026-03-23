/**
 * Layout + nav integration tests — TICKET-010b
 *
 * These tests exercise the layout shell crossing component boundaries:
 * - Sidebar + router: active nav state wired through MemoryRouter
 * - Sidebar + api.overview + usePolling: live badge counts from polling
 * - App shell: dark mode class on <html> element on mount
 * - Sidebar responsive width classes
 * - ModelBadge color classes in a composed context
 *
 * Component-isolation unit tests (builder's Sidebar.test.tsx and
 * ModelBadge.test.tsx) cover internal behavior. These tests confirm the
 * boundaries work together correctly.
 *
 * Fetch is stubbed at the global boundary via vi.stubGlobal("fetch", vi.fn()),
 * matching the convention established in Sidebar.test.tsx.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "../App";
import Sidebar from "../components/Sidebar";
import ModelBadge from "../components/ModelBadge";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Wraps children in a fresh QueryClient + MemoryRouter.
 * Always use a new QueryClient per test to avoid cache pollution.
 */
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

function stubFetchWithOverview(overrides: Partial<{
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

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  document.documentElement.classList.remove("dark");
});

// ---------------------------------------------------------------------------
// Dark mode — App shell adds 'dark' class to <html> on mount
// ---------------------------------------------------------------------------

describe("App shell — dark mode class on html element", () => {
  it("adds the 'dark' class to the html element when the App mounts", () => {
    stubFetchWithOverview();
    render(<App />);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("dark class is on the html element, not on document.body", () => {
    stubFetchWithOverview();
    render(<App />);
    expect(document.documentElement.tagName).toBe("HTML");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.body.classList.contains("dark")).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Sidebar active nav state — router + Sidebar boundary
//
// These tests confirm that NavLink active state is correctly wired through
// the router. We use MemoryRouter (not BrowserRouter from App) to control
// the initial path per test without window.location state leaking between tests.
// Active state at the Sidebar+router boundary is distinct from
// Sidebar.test.tsx's unit assertions — here we test navigation across routes
// within a single rendered tree.
// ---------------------------------------------------------------------------

describe("Sidebar active nav state — router boundary integration", () => {
  it("Overview link is active with aria-current='page' when the initial path is '/'", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/") });

    expect(screen.getByRole("link", { name: /overview/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("Agents link is active with aria-current='page' when the initial path is '/agents'", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/agents") });

    expect(screen.getByRole("link", { name: /agents/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("Board link is active with aria-current='page' when the initial path is '/board'", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/board") });

    expect(screen.getByRole("link", { name: /board/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("Messages link is active with aria-current='page' when the initial path is '/messages'", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/messages") });

    expect(screen.getByRole("link", { name: /messages/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("ADRs link is active with aria-current='page' when the initial path is '/adrs'", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/adrs") });

    expect(screen.getByRole("link", { name: /adrs/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("Process link is active with aria-current='page' when the initial path is '/process'", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/process") });

    expect(screen.getByRole("link", { name: /process/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("Overview link uses exact matching and is NOT active on the /agents path", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/agents") });

    // Overview NavLink has end={true} — must not match /agents
    expect(screen.getByRole("link", { name: /overview/i })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("only one nav link has aria-current='page' at any given path", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/messages") });

    const activeLinkCount = screen
      .getAllByRole("link")
      .filter((l) => l.getAttribute("aria-current") === "page").length;

    expect(activeLinkCount).toBe(1);
  });

  it("active nav link has bg-accent class applied by NavLink at '/board'", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/board") });

    expect(screen.getByRole("link", { name: /board/i }).className).toMatch(/bg-accent/);
  });

  it("inactive nav links do not have bg-accent class", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper("/board") });

    // All links except Board should be inactive
    const inactiveLinks = screen
      .getAllByRole("link")
      .filter((l) => !l.getAttribute("aria-current"));

    for (const link of inactiveLinks) {
      expect(link.className).not.toMatch(/\bbg-accent\b(?!\/)/);
    }
  });
});

// ---------------------------------------------------------------------------
// Sidebar live badges — polling from /api/overview
//
// These tests confirm the Sidebar + api.overview() + usePolling boundary:
// badge data flows from the mock fetch response through the API client and
// hook, and is rendered correctly in the sidebar.
// ---------------------------------------------------------------------------

describe("Sidebar live badges — api.overview polling integration", () => {
  it("shows unread message badge after overview data arrives with unresolved messages", async () => {
    stubFetchWithOverview({ unread: 5 });
    render(<Sidebar />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText(/5 unread messages/i)).toBeInTheDocument();
    });
  });

  it("shows blocked ticket badge after overview data arrives with blocked tickets", async () => {
    stubFetchWithOverview({ blocked: 3 });
    render(<Sidebar />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText(/3 blocked tickets/i)).toBeInTheDocument();
    });
  });

  it("shows pending proposal badge after overview data arrives with proposals in review", async () => {
    stubFetchWithOverview({ pendingProposals: 2 });
    render(<Sidebar />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText(/2 pending proposals/i)).toBeInTheDocument();
    });
  });

  it("no badges are shown when all counts are zero after overview data arrives", async () => {
    stubFetchWithOverview({ unread: 0, blocked: 0, pendingProposals: 0 });
    render(<Sidebar />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    expect(screen.queryByLabelText(/unread messages/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/blocked tickets/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/pending proposals/i)).not.toBeInTheDocument();
  });

  it("overview polling calls /api/overview with a GET request", async () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/overview"),
        expect.objectContaining({ method: "GET" })
      );
    });
  });

  it("badge count is capped and displays '99+' when a count exceeds 99", async () => {
    stubFetchWithOverview({ unread: 150 });
    render(<Sidebar />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByText("99+")).toBeInTheDocument();
    });
  });

  it("multiple badges render simultaneously when multiple counts are non-zero", async () => {
    stubFetchWithOverview({ unread: 4, blocked: 2, pendingProposals: 1 });
    render(<Sidebar />, { wrapper: makeWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText(/4 unread messages/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/2 blocked tickets/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/1 pending proposals/i)).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// Sidebar responsive width classes
// ---------------------------------------------------------------------------

describe("Sidebar — responsive width classes", () => {
  it("sidebar nav element has w-12 class for icon-only layout on small screens", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper() });

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    expect(nav.className).toMatch(/w-12/);
  });

  it("sidebar nav element has md:w-52 class for full-label layout at the md breakpoint", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper() });

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    expect(nav.className).toMatch(/md:w-52/);
  });

  it("visual label spans have hidden md:block class so they are collapsed on mobile", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper() });

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    // One aria-hidden visual label span per nav item (6 items)
    const hiddenLabels = nav.querySelectorAll(".hidden.md\\:block");
    expect(hiddenLabels.length).toBe(6);
  });

  it("screen-reader labels are always present in the DOM regardless of screen size", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper() });

    // These use sr-only but are always in the DOM — getByRole works via accessible name
    for (const label of [/overview/i, /agents/i, /board/i, /messages/i, /adrs/i, /process/i]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
  });

  it("sidebar nav has both w-12 and md:w-52 classes simultaneously for responsive behavior", () => {
    stubFetchWithOverview();
    render(<Sidebar />, { wrapper: makeWrapper() });

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    expect(nav.className).toMatch(/w-12/);
    expect(nav.className).toMatch(/md:w-52/);
  });
});

// ---------------------------------------------------------------------------
// ModelBadge color integration — composed with other elements
//
// ModelBadge.test.tsx (builder's unit tests) covers individual props.
// These tests confirm the color system renders correctly when ModelBadge
// instances are composed in the same render tree.
// ---------------------------------------------------------------------------

describe("ModelBadge color integration — composed render context", () => {
  it("opus badge has purple color class when rendered alongside all three model types", () => {
    const { container } = render(
      <div>
        <ModelBadge model="opus" />
        <ModelBadge model="sonnet" />
        <ModelBadge model="haiku" />
      </div>
    );

    const opusBadge = Array.from(container.querySelectorAll("span[aria-label]")).find(
      (b) => b.getAttribute("aria-label")?.match(/opus/i)
    ) as HTMLElement;

    expect(opusBadge.className).toMatch(/purple/);
  });

  it("sonnet badge has blue color class when rendered alongside all three model types", () => {
    const { container } = render(
      <div>
        <ModelBadge model="opus" />
        <ModelBadge model="sonnet" />
        <ModelBadge model="haiku" />
      </div>
    );

    const sonnetBadge = Array.from(container.querySelectorAll("span[aria-label]")).find(
      (b) => b.getAttribute("aria-label")?.match(/sonnet/i)
    ) as HTMLElement;

    expect(sonnetBadge.className).toMatch(/blue/);
  });

  it("haiku badge has green color class when rendered alongside all three model types", () => {
    const { container } = render(
      <div>
        <ModelBadge model="opus" />
        <ModelBadge model="sonnet" />
        <ModelBadge model="haiku" />
      </div>
    );

    const haikuBadge = Array.from(container.querySelectorAll("span[aria-label]")).find(
      (b) => b.getAttribute("aria-label")?.match(/haiku/i)
    ) as HTMLElement;

    expect(haikuBadge.className).toMatch(/green/);
  });

  it("all three model badge color families are distinct from each other", () => {
    const { container } = render(
      <div>
        <ModelBadge model="opus" />
        <ModelBadge model="sonnet" />
        <ModelBadge model="haiku" />
      </div>
    );

    const badges = Array.from(container.querySelectorAll("span[aria-label]"));
    const classNames = badges.map((b) => b.className);
    const [opusClass, sonnetClass, haikuClass] = classNames;

    expect(opusClass).not.toBe(sonnetClass);
    expect(sonnetClass).not.toBe(haikuClass);
    expect(opusClass).not.toBe(haikuClass);
  });

  it("ModelBadge retains its model color class when an extra className is applied", () => {
    const { container } = render(
      <ModelBadge model="opus" className="extra-class ml-2" />
    );
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/purple/);
    expect(badge.className).toMatch(/extra-class/);
  });

  it("renders all three model badges with accessible aria-labels describing each model", () => {
    render(
      <div>
        <ModelBadge model="opus" />
        <ModelBadge model="sonnet" />
        <ModelBadge model="haiku" />
      </div>
    );

    expect(screen.getByLabelText(/model: opus/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/model: sonnet/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/model: haiku/i)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Sidebar + ParseErrorBanner wiring in App shell — structure verification
// ---------------------------------------------------------------------------

describe("App shell — Sidebar and ParseErrorBanner are rendered together", () => {
  it("renders both the sidebar navigation and the content area in the same shell", () => {
    stubFetchWithOverview();
    const { container } = render(<App />);

    // Sidebar present
    expect(screen.getByRole("navigation", { name: /main navigation/i })).toBeInTheDocument();
    // Content area present (contains Routes)
    expect(container.querySelector(".flex.flex-col.flex-1")).toBeInTheDocument();
  });

  it("sidebar and content area are siblings in a flex row layout", () => {
    stubFetchWithOverview();
    const { container } = render(<App />);

    const shell = container.querySelector(".min-h-screen.flex");
    expect(shell).not.toBeNull();

    const children = Array.from(shell!.children);
    // First child: nav (sidebar), second child: content area div
    expect(children[0].tagName).toBe("NAV");
    expect(children[1].classList.contains("flex-1")).toBe(true);
  });
});
