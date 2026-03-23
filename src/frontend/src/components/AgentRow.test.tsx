import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AgentRow from "./AgentRow";
import type { Agent } from "@/lib/types";

const baseAgent: Agent = {
  id: "fe-maya",
  name: "fe-maya",
  description: "Frontend developer",
  model: "sonnet",
  status: "active",
  ticket: "TICKET-011",
  last_run: "2026-03-22T10:00:00Z",
  inbox_count: 3,
  started_at: "2026-03-22T09:00:00Z",
  updated_at: "2026-03-22T10:00:00Z",
};

function renderRow(agent: Agent = baseAgent) {
  return render(
    <table>
      <tbody>
        <AgentRow agent={agent} />
      </tbody>
    </table>,
    { wrapper: MemoryRouter }
  );
}

describe("AgentRow — agent name", () => {
  it("displays the agent name", () => {
    renderRow();
    expect(screen.getByRole("link", { name: /fe-maya/i })).toBeInTheDocument();
  });

  it("agent name links to /messages filtered by agent id", () => {
    renderRow();
    const link = screen.getByRole("link", { name: /fe-maya/i });
    expect(link).toHaveAttribute("href", "/messages?agent=fe-maya");
  });
});

describe("AgentRow — model badge", () => {
  it("shows the model badge with the agent's model", () => {
    renderRow();
    expect(screen.getByLabelText(/model: sonnet/i)).toBeInTheDocument();
  });

  it("shows opus model badge for opus agents", () => {
    renderRow({ ...baseAgent, model: "opus" });
    expect(screen.getByLabelText(/model: opus/i)).toBeInTheDocument();
  });
});

describe("AgentRow — status indicator", () => {
  it("shows 'Working' status label for active agents", () => {
    renderRow({ ...baseAgent, status: "active" });
    expect(screen.getByLabelText(/status: working/i)).toBeInTheDocument();
  });

  it("shows 'Idle' status label for idle agents", () => {
    renderRow({ ...baseAgent, status: "idle" });
    expect(screen.getByLabelText(/status: idle/i)).toBeInTheDocument();
  });

  it("shows 'Blocked' status label for blocked agents", () => {
    renderRow({ ...baseAgent, status: "blocked" });
    expect(screen.getByLabelText(/status: blocked/i)).toBeInTheDocument();
  });
});

describe("AgentRow — current ticket", () => {
  it("links the ticket to /board with ticket query param", () => {
    renderRow();
    const link = screen.getByRole("link", {
      name: /open ticket TICKET-011 on the board/i,
    });
    expect(link).toHaveAttribute("href", "/board?ticket=TICKET-011");
  });

  it("shows a dash when there is no current ticket", () => {
    renderRow({ ...baseAgent, ticket: null });
    // The ticket cell should not have a link
    const links = screen.getAllByRole("link");
    const ticketLink = links.find((l) =>
      l.getAttribute("href")?.startsWith("/board")
    );
    expect(ticketLink).toBeUndefined();
  });
});

describe("AgentRow — last run", () => {
  it("shows a formatted last run timestamp", () => {
    renderRow();
    // The cell renders a <time> element — confirm it's present with dateTime
    const timeEl = document.querySelector("time");
    expect(timeEl).not.toBeNull();
    expect(timeEl?.getAttribute("dateTime")).toBe("2026-03-22T10:00:00Z");
  });

  it("shows a dash when last_run is null", () => {
    renderRow({ ...baseAgent, last_run: null });
    const timeEl = document.querySelector("time");
    expect(timeEl?.textContent).toBe("—");
  });
});

describe("AgentRow — inbox count", () => {
  it("shows the inbox count when greater than 0", () => {
    renderRow();
    expect(screen.getByLabelText(/3 inbox messages/i)).toBeInTheDocument();
  });

  it("shows 0 when inbox count is 0", () => {
    renderRow({ ...baseAgent, inbox_count: 0 });
    expect(screen.getByLabelText(/0 inbox messages/i)).toBeInTheDocument();
  });
});

describe("AgentRow — accessibility", () => {
  it("renders as a <tr> element", () => {
    renderRow();
    expect(document.querySelector("tr")).not.toBeNull();
  });

  it("all links are keyboard-focusable anchor elements", () => {
    renderRow();
    const links = screen.getAllByRole("link");
    links.forEach((link) => {
      expect(link.tagName).toBe("A");
    });
  });
});
