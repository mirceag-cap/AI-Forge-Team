import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MessageRow from "./MessageRow";
import type { Message } from "@/lib/types";

const baseMessage: Message = {
  id: "msg-001",
  from_agent: "fe-maya",
  to_agent: "pm-ada",
  ticket_id: "TICKET-013",
  type: "handoff",
  requires_response: false,
  body: "Work is done.",
  timestamp: "2026-03-22T10:00:00Z",
};

function renderRow(
  message: Message = baseMessage,
  props: { agentModel?: string; showTicketLink?: boolean; unread?: boolean } = {}
) {
  return render(
    <MemoryRouter>
      <MessageRow message={message} {...props} />
    </MemoryRouter>
  );
}

describe("MessageRow — agent name and model badge", () => {
  it("renders the sender agent name", () => {
    renderRow();
    expect(screen.getByText("fe-maya")).toBeInTheDocument();
  });

  it("renders a ModelBadge when agentModel is provided", () => {
    renderRow(baseMessage, { agentModel: "sonnet" });
    expect(screen.getByLabelText(/model: sonnet/i)).toBeInTheDocument();
  });

  it("does not render a ModelBadge when agentModel is absent", () => {
    renderRow(baseMessage, { agentModel: undefined });
    expect(screen.queryByLabelText(/model:/i)).not.toBeInTheDocument();
  });
});

describe("MessageRow — ticket ID link", () => {
  it("renders the ticket ID as a link when showTicketLink=true", () => {
    renderRow(baseMessage, { showTicketLink: true });
    const link = screen.getByRole("link", {
      name: /open ticket TICKET-013 on the board/i,
    });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute(
      "href",
      "/board?ticket=TICKET-013"
    );
  });

  it("shows the ticket ID text inside the link", () => {
    renderRow(baseMessage, { showTicketLink: true });
    expect(screen.getByText("TICKET-013")).toBeInTheDocument();
  });

  it("does not render a ticket link when showTicketLink=false", () => {
    renderRow(baseMessage, { showTicketLink: false });
    expect(
      screen.queryByRole("link", { name: /open ticket/i })
    ).not.toBeInTheDocument();
  });

  it("defaults to showing the ticket link when showTicketLink is omitted", () => {
    renderRow();
    expect(
      screen.getByRole("link", { name: /open ticket TICKET-013 on the board/i })
    ).toBeInTheDocument();
  });
});

describe("MessageRow — TypeBadge", () => {
  it("renders a TypeBadge for the message type", () => {
    renderRow(baseMessage);
    expect(screen.getByLabelText(/message type: handoff/i)).toBeInTheDocument();
  });

  it("renders the correct TypeBadge for type=blocker", () => {
    renderRow({ ...baseMessage, type: "blocker" });
    expect(screen.getByLabelText(/message type: blocker/i)).toBeInTheDocument();
  });

  it("renders the correct TypeBadge for type=question", () => {
    renderRow({ ...baseMessage, type: "question" });
    expect(screen.getByLabelText(/message type: question/i)).toBeInTheDocument();
  });

  it("renders the correct TypeBadge for type=status_update", () => {
    renderRow({ ...baseMessage, type: "status_update" });
    expect(
      screen.getByLabelText(/message type: status update/i)
    ).toBeInTheDocument();
  });
});

describe("MessageRow — timestamp", () => {
  it("renders a <time> element with the correct dateTime attribute", () => {
    renderRow();
    const timeEl = document.querySelector("time");
    expect(timeEl).not.toBeNull();
    expect(timeEl?.getAttribute("dateTime")).toBe("2026-03-22T10:00:00Z");
  });

  it("renders a human-readable formatted timestamp", () => {
    renderRow();
    const timeEl = document.querySelector("time");
    // The formatted value is locale-dependent but must be non-empty
    expect(timeEl?.textContent?.trim().length).toBeGreaterThan(0);
  });

  it("falls back to the raw string when timestamp is not a valid date", () => {
    renderRow({ ...baseMessage, timestamp: "not-a-date" });
    const timeEl = document.querySelector("time");
    expect(timeEl?.textContent).toBe("not-a-date");
  });
});

describe("MessageRow — unread / read state", () => {
  it("applies left-border accent classes when unread=true", () => {
    const { container } = renderRow(baseMessage, { unread: true });
    const article = container.querySelector("article");
    expect(article?.className).toMatch(/border-l-yellow-500/);
  });

  it("does not apply yellow left-border when unread=false", () => {
    const { container } = renderRow(baseMessage, { unread: false });
    const article = container.querySelector("article");
    expect(article?.className).not.toMatch(/border-l-yellow-500/);
  });

  it("shows 'needs reply' text when unread=true", () => {
    renderRow(baseMessage, { unread: true });
    expect(screen.getByText("needs reply")).toBeInTheDocument();
  });

  it("does not show 'needs reply' text when unread=false", () => {
    renderRow(baseMessage, { unread: false });
    expect(screen.queryByText("needs reply")).not.toBeInTheDocument();
  });

  it("defaults to not showing unread state when unread is omitted", () => {
    const { container } = renderRow();
    const article = container.querySelector("article");
    expect(article?.className).not.toMatch(/border-l-yellow-500/);
    expect(screen.queryByText("needs reply")).not.toBeInTheDocument();
  });
});

describe("MessageRow — message body", () => {
  it("renders the message body text", () => {
    renderRow();
    expect(screen.getByText("Work is done.")).toBeInTheDocument();
  });
});

describe("MessageRow — accessibility", () => {
  it("renders as an <article> with an aria-label describing the sender", () => {
    renderRow();
    expect(
      screen.getByRole("article", { name: /message from fe-maya/i })
    ).toBeInTheDocument();
  });

  it("'needs reply' indicator has an accessible aria-label", () => {
    renderRow(baseMessage, { unread: true });
    expect(screen.getByLabelText("Requires response")).toBeInTheDocument();
  });
});
