import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TicketCard from "./TicketCard";
import type { Ticket } from "@/lib/types";

const baseTicket: Ticket = {
  id: "TICKET-042",
  title: "Build the kanban board",
  status: "in_progress",
  blocked: false,
  assigned_to: "fe-maya",
  created_by: "pm-ada",
  priority: "high",
  message_count: 3,
  created_at: "2026-03-20T09:00:00Z",
  updated_at: "2026-03-22T10:00:00Z",
};

function renderCard(
  overrides: Partial<Ticket> = {},
  agentModel?: string,
  onClick = vi.fn()
) {
  return {
    onClick,
    ...render(
      <TicketCard
        ticket={{ ...baseTicket, ...overrides }}
        agentModel={agentModel}
        onClick={onClick}
      />
    ),
  };
}

// ─── ID badge ─────────────────────────────────────────────────────────────────

describe("TicketCard — ticket ID", () => {
  it("shows the ticket ID", () => {
    renderCard();
    expect(screen.getByText("TICKET-042")).toBeInTheDocument();
  });
});

// ─── Title ────────────────────────────────────────────────────────────────────

describe("TicketCard — title", () => {
  it("shows the ticket title", () => {
    renderCard();
    expect(screen.getByText("Build the kanban board")).toBeInTheDocument();
  });
});

// ─── Priority indicator ───────────────────────────────────────────────────────

describe("TicketCard — priority indicator", () => {
  it("shows high priority label in aria", () => {
    renderCard({ priority: "high" });
    expect(screen.getByLabelText(/high priority/i)).toBeInTheDocument();
  });

  it("shows medium priority label in aria", () => {
    renderCard({ priority: "medium" });
    expect(screen.getByLabelText(/medium priority/i)).toBeInTheDocument();
  });

  it("shows low priority label in aria", () => {
    renderCard({ priority: "low" });
    expect(screen.getByLabelText(/low priority/i)).toBeInTheDocument();
  });

  it("applies red color class for high priority dot", () => {
    renderCard({ priority: "high" });
    const dot = screen.getByLabelText(/high priority/i);
    expect(dot.className).toMatch(/red/);
  });

  it("applies yellow color class for medium priority dot", () => {
    renderCard({ priority: "medium" });
    const dot = screen.getByLabelText(/medium priority/i);
    expect(dot.className).toMatch(/yellow/);
  });

  it("applies green color class for low priority dot", () => {
    renderCard({ priority: "low" });
    const dot = screen.getByLabelText(/low priority/i);
    expect(dot.className).toMatch(/green/);
  });
});

// ─── Assigned agent ───────────────────────────────────────────────────────────

describe("TicketCard — assigned agent", () => {
  it("shows the assigned agent name", () => {
    renderCard({ assigned_to: "fe-maya" });
    expect(screen.getByText("fe-maya")).toBeInTheDocument();
  });

  it("shows the model badge when agentModel is provided", () => {
    renderCard({ assigned_to: "fe-maya" }, "sonnet");
    expect(screen.getByLabelText(/model: sonnet/i)).toBeInTheDocument();
  });

  it("does not show model badge when agentModel is not provided", () => {
    renderCard({ assigned_to: "fe-maya" });
    expect(screen.queryByLabelText(/model:/i)).not.toBeInTheDocument();
  });

  it("does not show agent section when unassigned", () => {
    renderCard({ assigned_to: null });
    expect(screen.queryByText("fe-maya")).not.toBeInTheDocument();
  });
});

// ─── Blocked state ────────────────────────────────────────────────────────────

describe("TicketCard — blocked state", () => {
  it("shows Blocked text when ticket is blocked", () => {
    renderCard({ blocked: true });
    expect(screen.getByText("Blocked")).toBeInTheDocument();
  });

  it("shows a blocked icon span with aria-label when ticket is blocked", () => {
    renderCard({ blocked: true });
    // The blocked span has aria-label="Blocked"; the card article aria-label also
    // contains "blocked". getAllByLabelText finds both — we just confirm at least one exists.
    const indicators = screen.getAllByLabelText(/blocked/i);
    expect(indicators.length).toBeGreaterThanOrEqual(1);
  });

  it("does not show Blocked text for non-blocked tickets", () => {
    renderCard({ blocked: false });
    expect(screen.queryByText("Blocked")).not.toBeInTheDocument();
  });

  it("applies a thicker left border when blocked", () => {
    const { container } = renderCard({ blocked: true });
    const card = container.firstChild as HTMLElement;
    // Check for border-l-4 (thicker left border) as the visual blocked indicator
    expect(card.className).toMatch(/border-l-4/);
  });

  it("applies inline red border-left style when blocked", () => {
    const { container } = renderCard({ blocked: true });
    const card = container.firstChild as HTMLElement;
    // Inline style ensures the color is applied regardless of Tailwind merge resolution
    expect(card.style.borderLeftColor).toBeTruthy();
  });

  it("does not apply thick left border class when not blocked", () => {
    const { container } = renderCard({ blocked: false });
    const card = container.firstChild as HTMLElement;
    expect(card.className).not.toMatch(/border-l-4/);
  });

  it("does not apply inline red border style when not blocked", () => {
    const { container } = renderCard({ blocked: false });
    const card = container.firstChild as HTMLElement;
    expect(card.style.borderLeftColor).toBeFalsy();
  });
});

// ─── Interaction ──────────────────────────────────────────────────────────────

describe("TicketCard — click interaction", () => {
  it("calls onClick with the ticket id when clicked", async () => {
    const user = userEvent.setup();
    const { onClick } = renderCard();
    const card = screen.getByRole("button");
    await user.click(card);
    expect(onClick).toHaveBeenCalledWith("TICKET-042");
  });

  it("calls onClick when Enter is pressed", async () => {
    const user = userEvent.setup();
    const { onClick } = renderCard();
    const card = screen.getByRole("button");
    card.focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledWith("TICKET-042");
  });

  it("calls onClick when Space is pressed", async () => {
    const user = userEvent.setup();
    const { onClick } = renderCard();
    const card = screen.getByRole("button");
    card.focus();
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledWith("TICKET-042");
  });
});

// ─── Accessibility ────────────────────────────────────────────────────────────

describe("TicketCard — accessibility", () => {
  it("has role=button for keyboard accessibility", () => {
    renderCard();
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("has a descriptive aria-label including the ticket id and title", () => {
    renderCard();
    expect(
      screen.getByRole("button", { name: /TICKET-042.*Build the kanban board/i })
    ).toBeInTheDocument();
  });

  it("includes 'blocked' in aria-label when blocked", () => {
    renderCard({ blocked: true });
    expect(
      screen.getByRole("button", { name: /blocked/i })
    ).toBeInTheDocument();
  });

  it("is keyboard-focusable (tabIndex 0)", () => {
    renderCard();
    const card = screen.getByRole("button");
    expect(card).toHaveAttribute("tabIndex", "0");
  });
});
