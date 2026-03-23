import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ProcessRow from "./ProcessRow";
import type { Proposal } from "@/lib/types";

const baseRecord: Proposal = {
  id: "PROP-001",
  date: "2026-03-01",
  type: "process",
  affects: "Agent communication protocol",
  requires_human: false,
  reviewed_at: null,
  body: "We updated the protocol because...",
};

function renderRow(record: Proposal = baseRecord, onClick = vi.fn()) {
  return render(
    <table>
      <tbody>
        <ProcessRow record={record} onClick={onClick} />
      </tbody>
    </table>,
    { wrapper: MemoryRouter }
  );
}

// ─── Content rendering ─────────────────────────────────────────────────────────

describe("ProcessRow — content", () => {
  it("shows the record ID", () => {
    renderRow();
    expect(screen.getByText("PROP-001")).toBeInTheDocument();
  });

  it("shows the affects description", () => {
    renderRow();
    expect(screen.getByText("Agent communication protocol")).toBeInTheDocument();
  });

  it("shows the formatted date as a <time> element", () => {
    renderRow();
    const timeEl = document.querySelector("time");
    expect(timeEl).not.toBeNull();
    expect(timeEl?.getAttribute("dateTime")).toBe("2026-03-01");
  });
});

// ─── Type badge ────────────────────────────────────────────────────────────────

describe("ProcessRow — type badge", () => {
  it("shows 'Process' badge for process type", () => {
    renderRow({ ...baseRecord, type: "process" });
    expect(screen.getByLabelText(/type: process/i)).toBeInTheDocument();
  });

  it("shows 'Architecture' badge for architecture type", () => {
    renderRow({ ...baseRecord, type: "architecture" });
    expect(screen.getByLabelText(/type: architecture/i)).toBeInTheDocument();
  });

  it("shows 'KB' badge for kb type", () => {
    renderRow({ ...baseRecord, type: "kb" });
    expect(screen.getByLabelText(/type: kb/i)).toBeInTheDocument();
  });

  it("applies blue styling for process type", () => {
    renderRow({ ...baseRecord, type: "process" });
    const badge = screen.getByLabelText(/type: process/i);
    expect(badge.className).toMatch(/blue/);
  });

  it("applies purple styling for architecture type", () => {
    renderRow({ ...baseRecord, type: "architecture" });
    const badge = screen.getByLabelText(/type: architecture/i);
    expect(badge.className).toMatch(/purple/);
  });

  it("applies gray styling for kb type", () => {
    renderRow({ ...baseRecord, type: "kb" });
    const badge = screen.getByLabelText(/type: kb/i);
    expect(badge.className).toMatch(/zinc/);
  });
});

// ─── Interaction ───────────────────────────────────────────────────────────────

describe("ProcessRow — interaction", () => {
  it("calls onClick with the record when the row is clicked", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderRow(baseRecord, onClick);
    const row = screen.getByRole("button", { name: /open process record PROP-001/i });
    await user.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledWith(baseRecord);
  });

  it("calls onClick when Enter is pressed on the row", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderRow(baseRecord, onClick);
    const row = screen.getByRole("button", { name: /open process record PROP-001/i });
    row.focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("calls onClick when Space is pressed on the row", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderRow(baseRecord, onClick);
    const row = screen.getByRole("button", { name: /open process record PROP-001/i });
    row.focus();
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

// ─── Accessibility ─────────────────────────────────────────────────────────────

describe("ProcessRow — accessibility", () => {
  it("renders as a <tr> element", () => {
    renderRow();
    expect(document.querySelector("tr")).not.toBeNull();
  });

  it("has role=button with an accessible label", () => {
    renderRow();
    expect(
      screen.getByRole("button", {
        name: /open process record PROP-001: Agent communication protocol/i,
      })
    ).toBeInTheDocument();
  });

  it("is keyboard focusable (tabIndex=0)", () => {
    renderRow();
    const row = screen.getByRole("button", { name: /open process record PROP-001/i });
    expect(row.getAttribute("tabIndex")).toBe("0");
  });

  it("type badge uses text label, not color alone", () => {
    renderRow({ ...baseRecord, type: "process" });
    const badge = screen.getByLabelText(/type: process/i);
    expect(badge.textContent).toBe("Process");
  });
});
