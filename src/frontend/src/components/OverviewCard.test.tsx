import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Bot } from "lucide-react";
import OverviewCard from "./OverviewCard";
import type { OverviewCardProps } from "./OverviewCard";

// Capture navigation calls from useNavigate
const mockNavigate = vi.fn();
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

afterEach(() => {
  vi.clearAllMocks();
});

const baseProps: OverviewCardProps = {
  title: "Agents",
  value: 6,
  valueLabel: "total agents",
  Icon: Bot,
  href: "/agents",
};

function renderCard(overrides: Partial<OverviewCardProps> = {}) {
  return render(
    <MemoryRouter>
      <OverviewCard {...baseProps} {...overrides} />
    </MemoryRouter>
  );
}

// ─── Title ────────────────────────────────────────────────────────────────────

describe("OverviewCard — title", () => {
  it("shows the card title", () => {
    renderCard();
    expect(screen.getByText("Agents")).toBeInTheDocument();
  });
});

// ─── Primary value ────────────────────────────────────────────────────────────

describe("OverviewCard — primary value", () => {
  it("shows the primary numeric value", () => {
    renderCard({ value: 12 });
    expect(screen.getByText("12")).toBeInTheDocument();
  });

  it("shows zero when value is 0", () => {
    renderCard({ value: 0 });
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

// ─── Sub-stats ────────────────────────────────────────────────────────────────

describe("OverviewCard — sub-stats", () => {
  it("shows sub-stat labels and values when provided", () => {
    renderCard({
      subStats: [
        { label: "running", value: 3, colorClass: "text-green-400" },
        { label: "idle", value: 3 },
      ],
    });
    expect(screen.getByText("running")).toBeInTheDocument();
    expect(screen.getByText("idle")).toBeInTheDocument();
  });

  it("renders aria-labels for each sub-stat value", () => {
    renderCard({
      subStats: [
        { label: "running", value: 3 },
        { label: "idle", value: 2 },
      ],
    });
    expect(screen.getByLabelText(/3 running/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/2 idle/i)).toBeInTheDocument();
  });

  it("does not render sub-stats section when subStats is not provided", () => {
    renderCard({ subStats: undefined });
    expect(screen.queryByRole("list", { name: /breakdown/i })).not.toBeInTheDocument();
  });

  it("does not render sub-stats section when subStats is empty", () => {
    renderCard({ subStats: [] });
    expect(screen.queryByRole("list", { name: /breakdown/i })).not.toBeInTheDocument();
  });
});

// ─── Alert badge ──────────────────────────────────────────────────────────────

describe("OverviewCard — alert badge", () => {
  it("shows the alert badge when alert count > 0", () => {
    renderCard({ alert: { count: 2, label: "blocked" } });
    // Use getByText targeting visible badge text to avoid ambiguity with card aria-label
    expect(screen.getByText(/2 blocked/i)).toBeInTheDocument();
  });

  it("alert badge has a descriptive aria-label", () => {
    renderCard({ alert: { count: 5, label: "blocked" } });
    // The badge span itself has aria-label="5 blocked"; the card also has a wider aria-label.
    // getAllByLabelText finds both — we confirm the badge element with exact match exists.
    const elements = screen.getAllByLabelText(/5 blocked/i);
    expect(elements.length).toBeGreaterThanOrEqual(1);
  });

  it("does not show alert badge when alert is not provided", () => {
    renderCard({ alert: undefined });
    // No visible text for alert when none is set
    expect(screen.queryByText(/blocked/i)).not.toBeInTheDocument();
  });

  it("does not show alert badge when alert count is 0", () => {
    renderCard({ alert: { count: 0, label: "blocked" } });
    expect(screen.queryByText(/blocked/i)).not.toBeInTheDocument();
  });
});

// ─── Click interaction ────────────────────────────────────────────────────────

describe("OverviewCard — click interaction", () => {
  it("calls navigate with href when clicked", async () => {
    const user = userEvent.setup();
    renderCard({ href: "/agents" });
    const card = screen.getByRole("button");
    await user.click(card);
    expect(mockNavigate).toHaveBeenCalledWith("/agents");
  });

  it("calls navigate with the correct href when multiple cards are rendered", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <OverviewCard {...baseProps} href="/agents" title="Agents" />
        <OverviewCard {...baseProps} href="/board" title="Board" />
      </MemoryRouter>
    );
    const boardCard = screen.getByRole("button", { name: /Board/i });
    await user.click(boardCard);
    expect(mockNavigate).toHaveBeenCalledWith("/board");
  });
});

// ─── Keyboard interaction ─────────────────────────────────────────────────────

describe("OverviewCard — keyboard interaction", () => {
  it("calls navigate when Enter is pressed", async () => {
    const user = userEvent.setup();
    renderCard({ href: "/agents" });
    const card = screen.getByRole("button");
    card.focus();
    await user.keyboard("{Enter}");
    expect(mockNavigate).toHaveBeenCalledWith("/agents");
  });

  it("calls navigate when Space is pressed", async () => {
    const user = userEvent.setup();
    renderCard({ href: "/agents" });
    const card = screen.getByRole("button");
    card.focus();
    await user.keyboard(" ");
    expect(mockNavigate).toHaveBeenCalledWith("/agents");
  });

  it("does not call navigate when other keys are pressed", async () => {
    const user = userEvent.setup();
    renderCard();
    const card = screen.getByRole("button");
    card.focus();
    await user.keyboard("{Escape}");
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

// ─── Accessibility ────────────────────────────────────────────────────────────

describe("OverviewCard — accessibility", () => {
  it("has role=button", () => {
    renderCard();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("has tabIndex=0 so it is keyboard-focusable", () => {
    renderCard();
    expect(screen.getByRole("button")).toHaveAttribute("tabIndex", "0");
  });

  it("has a descriptive aria-label that includes the title", () => {
    renderCard({ title: "Agents", value: 6, valueLabel: "total agents" });
    expect(
      screen.getByRole("button", { name: /Agents/i })
    ).toBeInTheDocument();
  });

  it("includes value and valueLabel in aria-label", () => {
    renderCard({ value: 6, valueLabel: "total agents" });
    expect(
      screen.getByRole("button", { name: /6 total agents/i })
    ).toBeInTheDocument();
  });

  it("includes alert details in aria-label when alert count > 0", () => {
    renderCard({
      title: "Tickets",
      value: 10,
      valueLabel: "total tickets",
      alert: { count: 3, label: "blocked" },
    });
    expect(
      screen.getByRole("button", { name: /3 blocked/i })
    ).toBeInTheDocument();
  });

  it("includes ariaDescription in aria-label when provided", () => {
    renderCard({ ariaDescription: "across all sprints" });
    expect(
      screen.getByRole("button", { name: /across all sprints/i })
    ).toBeInTheDocument();
  });

  it("icon is hidden from screen readers with aria-hidden", () => {
    const { container } = renderCard();
    const svgEl = container.querySelector("svg");
    expect(svgEl).toHaveAttribute("aria-hidden", "true");
  });
});
