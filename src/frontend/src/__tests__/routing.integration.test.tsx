/**
 * Routing integration tests — full App component with BrowserRouter,
 * QueryClientProvider, and all six routes.
 *
 * These tests cross the boundary between router, provider, nav, and page
 * components. They do NOT test individual page internals (builder's unit tests
 * cover that) — they verify the full routing shell behaves correctly.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";

// MemoryRouter is not used here — we render App which includes BrowserRouter,
// so navigation is driven by userEvent clicks to verify the full wiring.

describe("App routing — all six routes render their placeholder pages", () => {
  it("renders the Overview page at the root path on initial load", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /overview/i })).toBeInTheDocument();
  });

  it("renders the Agents page when the Agents nav link is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("link", { name: /agents/i }));

    expect(screen.getByRole("heading", { name: /agents/i })).toBeInTheDocument();
  });

  it("renders the Board page when the Board nav link is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("link", { name: /board/i }));

    expect(screen.getByRole("heading", { name: /board/i })).toBeInTheDocument();
  });

  it("renders the Messages page when the Messages nav link is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("link", { name: /messages/i }));

    expect(screen.getByRole("heading", { name: /messages/i })).toBeInTheDocument();
  });

  it("renders the ADRs page when the ADRs nav link is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("link", { name: /adrs/i }));

    expect(screen.getByRole("heading", { name: /adrs/i })).toBeInTheDocument();
  });

  it("renders the Process page when the Process nav link is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("link", { name: /process/i }));

    expect(screen.getByRole("heading", { name: /process/i })).toBeInTheDocument();
  });
});

describe("App routing — navigation shell", () => {
  it("renders all six nav links in the navigation bar", () => {
    render(<App />);

    const nav = screen.getByRole("navigation", { name: /main navigation/i });
    const links = nav.querySelectorAll("a");

    expect(links).toHaveLength(6);
  });

  it("nav contains links for every route: Overview, Agents, Board, Messages, ADRs, Process", () => {
    render(<App />);

    const nav = screen.getByRole("navigation", { name: /main navigation/i });

    expect(nav).toContainElement(screen.getByRole("link", { name: /overview/i }));
    expect(nav).toContainElement(screen.getByRole("link", { name: /agents/i }));
    expect(nav).toContainElement(screen.getByRole("link", { name: /board/i }));
    expect(nav).toContainElement(screen.getByRole("link", { name: /messages/i }));
    expect(nav).toContainElement(screen.getByRole("link", { name: /adrs/i }));
    expect(nav).toContainElement(screen.getByRole("link", { name: /process/i }));
  });

  it("navigating between routes swaps page content without a full reload", async () => {
    const user = userEvent.setup();
    render(<App />);

    // Navigate to Agents
    await user.click(screen.getByRole("link", { name: /agents/i }));
    expect(screen.getByRole("heading", { name: /agents/i })).toBeInTheDocument();

    // Navigate to Board — Agents heading should be gone
    await user.click(screen.getByRole("link", { name: /board/i }));
    expect(screen.getByRole("heading", { name: /board/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /agents/i })).not.toBeInTheDocument();

    // Navigate to Messages — Board heading should be gone
    await user.click(screen.getByRole("link", { name: /messages/i }));
    expect(screen.getByRole("heading", { name: /messages/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /board/i })).not.toBeInTheDocument();
  });

  it("each page is wrapped in a <main> landmark element", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    const routeChecks = [
      { link: /agents/i },
      { link: /board/i },
      { link: /messages/i },
      { link: /adrs/i },
      { link: /process/i },
    ];

    for (const { link } of routeChecks) {
      await user.click(screen.getByRole("link", { name: link }));
      expect(container.querySelector("main")).not.toBeNull();
    }
  });
});

describe("App routing — QueryClientProvider integration", () => {
  it("renders without error when QueryClientProvider wraps the router", () => {
    // App includes QueryClientProvider internally — if it weren't wired
    // correctly, any component using useQuery would throw
    expect(() => render(<App />)).not.toThrow();
  });

  it("renders the AI Forge brand label in the navigation header", () => {
    render(<App />);
    expect(screen.getByText(/ai forge/i)).toBeInTheDocument();
  });
});
