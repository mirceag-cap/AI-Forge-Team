import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TicketDrawer from "./TicketDrawer";
import type { Ticket, Message, ADR } from "@/lib/types";

const baseTicket: Ticket = {
  id: "TICKET-042",
  title: "Build the kanban board",
  status: "in_progress",
  blocked: false,
  assigned_to: "fe-maya",
  created_by: "pm-ada",
  priority: "medium",
  message_count: 0,
  created_at: "2026-03-20T09:00:00Z",
  updated_at: "2026-03-22T10:00:00Z",
};

const baseMessage: Message = {
  id: "msg-001",
  from_agent: "fe-maya",
  to_agent: "pm-ada",
  ticket_id: "TICKET-042",
  type: "handoff",
  requires_response: false,
  body: "Done with implementation",
  timestamp: "2026-03-22T12:00:00Z",
};

const baseAdr: ADR = {
  id: "ADR-003",
  title: "Use shadcn/ui for component library",
  status: "accepted",
  date: "2026-03-01",
  ticket: "TICKET-042",
  body: "We decided to use shadcn/ui.",
};

function renderDrawer(
  overrides: {
    ticket?: Partial<Ticket> | null;
    messages?: Message[];
    adrs?: ADR[];
    agentModel?: string;
    open?: boolean;
    onClose?: () => void;
  } = {}
) {
  const props = {
    ticket: overrides.ticket === null ? null : { ...baseTicket, ...(overrides.ticket ?? {}) },
    messages: overrides.messages ?? [],
    adrs: overrides.adrs ?? [],
    agentModel: overrides.agentModel,
    open: overrides.open ?? true,
    onClose: overrides.onClose ?? vi.fn(),
  };
  return { onClose: props.onClose, ...render(<TicketDrawer {...props} />) };
}

// ─── Rendering when closed / null ─────────────────────────────────────────────

describe("TicketDrawer — renders nothing for null ticket", () => {
  it("renders nothing when ticket is null", () => {
    const { container } = renderDrawer({ ticket: null });
    expect(container.firstChild).toBeNull();
  });
});

// ─── Header content ───────────────────────────────────────────────────────────

describe("TicketDrawer — header", () => {
  it("shows the ticket title", () => {
    renderDrawer();
    expect(screen.getByText("Build the kanban board")).toBeInTheDocument();
  });

  it("shows the ticket ID", () => {
    renderDrawer();
    expect(screen.getByText("TICKET-042")).toBeInTheDocument();
  });

  it("shows the priority badge", () => {
    renderDrawer({ ticket: { priority: "high" } });
    expect(screen.getByLabelText(/priority: high/i)).toBeInTheDocument();
  });

  it("shows the Blocked badge when ticket is blocked", () => {
    renderDrawer({ ticket: { blocked: true } });
    // At least one "Blocked" text exists in the header
    expect(screen.getAllByText("Blocked").length).toBeGreaterThan(0);
  });

  it("does not show Blocked badge when ticket is not blocked", () => {
    renderDrawer({ ticket: { blocked: false } });
    expect(screen.queryAllByText("Blocked")).toHaveLength(0);
  });
});

// ─── Metadata ─────────────────────────────────────────────────────────────────

describe("TicketDrawer — metadata", () => {
  it("shows the assigned agent name", () => {
    renderDrawer();
    // fe-maya appears as assigned agent name — use getAllByText since it may appear in messages too
    expect(screen.getAllByText("fe-maya").length).toBeGreaterThanOrEqual(1);
  });

  it("shows the model badge for the assigned agent", () => {
    renderDrawer({ agentModel: "sonnet" });
    expect(screen.getByLabelText(/model: sonnet/i)).toBeInTheDocument();
  });

  it("shows the created_by field", () => {
    renderDrawer();
    expect(screen.getByText("pm-ada")).toBeInTheDocument();
  });

  it("shows a dash when no agent assigned", () => {
    renderDrawer({ ticket: { assigned_to: null } });
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

// ─── Message thread ───────────────────────────────────────────────────────────

describe("TicketDrawer — message thread", () => {
  it("shows empty state when there are no messages", () => {
    renderDrawer({ messages: [] });
    expect(screen.getByText(/no messages for this ticket yet/i)).toBeInTheDocument();
  });

  it("shows message body text", () => {
    renderDrawer({ messages: [baseMessage] });
    expect(screen.getByText("Done with implementation")).toBeInTheDocument();
  });

  it("shows the sender name in the message row", () => {
    // Use an unassigned ticket so "be-silas" only appears in the message, not metadata
    renderDrawer({
      ticket: { assigned_to: null },
      messages: [{ ...baseMessage, from_agent: "be-silas" }],
    });
    expect(screen.getByText("be-silas")).toBeInTheDocument();
  });

  it("shows the message count in the section heading", () => {
    renderDrawer({ messages: [baseMessage] });
    expect(screen.getByText("(1)")).toBeInTheDocument();
  });

  it("shows correct message type label", () => {
    renderDrawer({ messages: [baseMessage] });
    expect(screen.getByText("handoff")).toBeInTheDocument();
  });

  it("shows 'needs reply' indicator for messages requiring response", () => {
    renderDrawer({
      messages: [{ ...baseMessage, requires_response: true, type: "question" }],
    });
    expect(screen.getByLabelText(/requires response/i)).toBeInTheDocument();
  });

  it("shows a blocker type message type label", () => {
    renderDrawer({
      messages: [{ ...baseMessage, type: "blocker" }],
    });
    expect(screen.getByText("blocker")).toBeInTheDocument();
  });
});

// ─── Related ADRs ─────────────────────────────────────────────────────────────

describe("TicketDrawer — related ADRs", () => {
  it("shows ADR ID and title", () => {
    renderDrawer({ adrs: [baseAdr] });
    expect(screen.getByText("ADR-003")).toBeInTheDocument();
    expect(screen.getByText("Use shadcn/ui for component library")).toBeInTheDocument();
  });

  it("shows ADR status", () => {
    renderDrawer({ adrs: [baseAdr] });
    expect(screen.getByText("accepted")).toBeInTheDocument();
  });

  it("does not render the ADRs section when there are no ADRs", () => {
    renderDrawer({ adrs: [] });
    expect(screen.queryByText(/related adrs/i)).not.toBeInTheDocument();
  });
});

// ─── Close / dismiss ──────────────────────────────────────────────────────────

describe("TicketDrawer — closing", () => {
  it("calls onClose when the close button is clicked", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();
    const closeBtn = screen.getByRole("button", { name: /close ticket drawer/i });
    await user.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the overlay is clicked", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();
    // The overlay is aria-hidden; select it by querying the DOM directly
    // It's the first aria-hidden element (the backdrop div)
    const overlays = document.querySelectorAll("[aria-hidden='true']");
    const backdrop = Array.from(overlays).find(
      (el) => el.tagName === "DIV" && (el as HTMLElement).style !== undefined
    ) as HTMLElement | undefined;
    expect(backdrop).toBeTruthy();
    if (backdrop) {
      await user.click(backdrop);
      expect(onClose).toHaveBeenCalledTimes(1);
    }
  });

  it("calls onClose when Escape is pressed", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ─── Accessibility ────────────────────────────────────────────────────────────

describe("TicketDrawer — accessibility", () => {
  it("has role=dialog on the panel", () => {
    renderDrawer();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("has aria-modal=true", () => {
    renderDrawer();
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
  });

  it("is labelled by the ticket title heading", () => {
    renderDrawer();
    const dialog = screen.getByRole("dialog");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const heading = document.getElementById(labelledBy!);
    expect(heading?.textContent).toContain("Build the kanban board");
  });

  it("close button is a button element", () => {
    renderDrawer();
    const closeBtn = screen.getByRole("button", { name: /close ticket drawer/i });
    expect(closeBtn.tagName).toBe("BUTTON");
  });

  it("sections have accessible headings", () => {
    renderDrawer({ messages: [baseMessage], adrs: [baseAdr] });
    expect(screen.getByText(/details/i)).toBeInTheDocument();
    expect(screen.getByText(/message thread/i)).toBeInTheDocument();
    expect(screen.getByText(/related adrs/i)).toBeInTheDocument();
  });
});

// ─── Open / closed visual state ───────────────────────────────────────────────

describe("TicketDrawer — open/closed transform", () => {
  it("applies translate-x-0 when open", () => {
    renderDrawer({ open: true });
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toMatch(/translate-x-0/);
  });

  it("applies translate-x-full when closed", () => {
    renderDrawer({ open: false });
    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toMatch(/translate-x-full/);
  });
});
