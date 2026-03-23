import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AgentCard from "./AgentCard";
import type { Agent } from "@/lib/types";

const baseAgent: Agent = {
  id: "pm-ada",
  name: "pm-ada",
  description: "Project manager",
  model: "opus",
  status: "active",
  ticket: "TICKET-012",
  last_run: "2026-03-22T08:30:00Z",
  inbox_count: 5,
  started_at: "2026-03-22T07:00:00Z",
  updated_at: "2026-03-22T08:30:00Z",
};

function renderCard(agent: Agent = baseAgent) {
  return render(<AgentCard agent={agent} />, { wrapper: MemoryRouter });
}

describe("AgentCard — agent name", () => {
  it("displays the agent name", () => {
    renderCard();
    expect(screen.getByRole("link", { name: /pm-ada/i })).toBeInTheDocument();
  });

  it("agent name links to /messages filtered by agent id", () => {
    renderCard();
    const link = screen.getByRole("link", { name: /pm-ada/i });
    expect(link).toHaveAttribute("href", "/messages?agent=pm-ada");
  });
});

describe("AgentCard — model badge", () => {
  it("shows the model badge for the agent's model", () => {
    renderCard();
    expect(screen.getByLabelText(/model: opus/i)).toBeInTheDocument();
  });

  it("shows haiku model badge for haiku agents", () => {
    renderCard({ ...baseAgent, model: "haiku" });
    expect(screen.getByLabelText(/model: haiku/i)).toBeInTheDocument();
  });
});

describe("AgentCard — status indicator", () => {
  it("shows 'Working' status for active agents", () => {
    renderCard({ ...baseAgent, status: "active" });
    expect(screen.getByLabelText(/status: working/i)).toBeInTheDocument();
  });

  it("shows 'Idle' status for idle agents", () => {
    renderCard({ ...baseAgent, status: "idle" });
    expect(screen.getByLabelText(/status: idle/i)).toBeInTheDocument();
  });

  it("shows 'Blocked' status for blocked agents", () => {
    renderCard({ ...baseAgent, status: "blocked" });
    expect(screen.getByLabelText(/status: blocked/i)).toBeInTheDocument();
  });
});

describe("AgentCard — current ticket", () => {
  it("links ticket to /board with ticket query param", () => {
    renderCard();
    const link = screen.getByRole("link", {
      name: /open ticket TICKET-012 on the board/i,
    });
    expect(link).toHaveAttribute("href", "/board?ticket=TICKET-012");
  });

  it("shows a dash when there is no current ticket", () => {
    renderCard({ ...baseAgent, ticket: null });
    const links = screen.getAllByRole("link");
    const ticketLink = links.find((l) =>
      l.getAttribute("href")?.startsWith("/board")
    );
    expect(ticketLink).toBeUndefined();
  });
});

describe("AgentCard — last run", () => {
  it("renders a <time> element with the correct dateTime attribute", () => {
    renderCard();
    const timeEl = document.querySelector("time");
    expect(timeEl).not.toBeNull();
    expect(timeEl?.getAttribute("dateTime")).toBe("2026-03-22T08:30:00Z");
  });

  it("shows a dash when last_run is null", () => {
    renderCard({ ...baseAgent, last_run: null });
    const timeEl = document.querySelector("time");
    expect(timeEl?.textContent).toBe("—");
  });
});

describe("AgentCard — inbox count", () => {
  it("shows inbox count badge when greater than 0", () => {
    renderCard();
    expect(screen.getByLabelText(/5 inbox messages/i)).toBeInTheDocument();
  });

  it("shows 0 when inbox count is 0", () => {
    renderCard({ ...baseAgent, inbox_count: 0 });
    expect(screen.getByLabelText(/0 inbox messages/i)).toBeInTheDocument();
  });
});

describe("AgentCard — accessibility", () => {
  it("renders as an <article> landmark with an accessible name", () => {
    renderCard();
    expect(
      screen.getByRole("article", { name: /agent: pm-ada/i })
    ).toBeInTheDocument();
  });

  it("all links are keyboard-focusable anchor elements", () => {
    renderCard();
    const links = screen.getAllByRole("link");
    links.forEach((link) => {
      expect(link.tagName).toBe("A");
    });
  });

  it("includes definition list terms for each metadata field", () => {
    renderCard();
    expect(screen.getByText(/current ticket/i)).toBeInTheDocument();
    expect(screen.getByText(/inbox/i)).toBeInTheDocument();
    expect(screen.getByText(/last run/i)).toBeInTheDocument();
  });
});
