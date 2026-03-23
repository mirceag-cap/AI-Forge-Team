import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ADRRow from "./ADRRow";
import type { ADR } from "@/lib/types";

const baseAdr: ADR = {
  id: "ADR-001",
  title: "Use React for the frontend",
  status: "accepted",
  date: "2026-03-01",
  ticket: "TICKET-010",
  body: "We chose React because...",
};

function renderRow(adr: ADR = baseAdr, onClick = vi.fn()) {
  return render(
    <table>
      <tbody>
        <ADRRow adr={adr} onClick={onClick} />
      </tbody>
    </table>,
    { wrapper: MemoryRouter }
  );
}

// ─── Content rendering ─────────────────────────────────────────────────────────

describe("ADRRow — content", () => {
  it("shows the ADR ID", () => {
    renderRow();
    expect(screen.getByText("ADR-001")).toBeInTheDocument();
  });

  it("shows the ADR title", () => {
    renderRow();
    expect(screen.getByText("Use React for the frontend")).toBeInTheDocument();
  });

  it("shows the formatted date", () => {
    renderRow();
    // The date cell uses a <time> element
    const timeEl = document.querySelector("time");
    expect(timeEl).not.toBeNull();
    expect(timeEl?.getAttribute("dateTime")).toBe("2026-03-01");
  });
});

// ─── Status badge ──────────────────────────────────────────────────────────────

describe("ADRRow — status badge", () => {
  it("shows 'Accepted' badge for accepted status", () => {
    renderRow({ ...baseAdr, status: "accepted" });
    expect(screen.getByLabelText(/status: accepted/i)).toBeInTheDocument();
  });

  it("shows 'Proposed' badge for proposed status", () => {
    renderRow({ ...baseAdr, status: "proposed" });
    expect(screen.getByLabelText(/status: proposed/i)).toBeInTheDocument();
  });

  it("shows 'Superseded' badge for superseded status", () => {
    renderRow({ ...baseAdr, status: "superseded" });
    expect(screen.getByLabelText(/status: superseded/i)).toBeInTheDocument();
  });

  it("shows 'Deprecated' badge for deprecated status", () => {
    renderRow({ ...baseAdr, status: "deprecated" });
    expect(screen.getByLabelText(/status: deprecated/i)).toBeInTheDocument();
  });

  it("applies green styling for accepted status", () => {
    renderRow({ ...baseAdr, status: "accepted" });
    const badge = screen.getByLabelText(/status: accepted/i);
    expect(badge.className).toMatch(/green/);
  });

  it("applies blue styling for proposed status", () => {
    renderRow({ ...baseAdr, status: "proposed" });
    const badge = screen.getByLabelText(/status: proposed/i);
    expect(badge.className).toMatch(/blue/);
  });

  it("applies orange styling for superseded status", () => {
    renderRow({ ...baseAdr, status: "superseded" });
    const badge = screen.getByLabelText(/status: superseded/i);
    expect(badge.className).toMatch(/orange/);
  });

  it("applies gray styling for deprecated status", () => {
    renderRow({ ...baseAdr, status: "deprecated" });
    const badge = screen.getByLabelText(/status: deprecated/i);
    expect(badge.className).toMatch(/zinc/);
  });
});

// ─── Interaction ───────────────────────────────────────────────────────────────

describe("ADRRow — interaction", () => {
  it("calls onClick with the ADR when the row is clicked", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderRow(baseAdr, onClick);
    const row = screen.getByRole("button", { name: /open adr ADR-001/i });
    await user.click(row);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledWith(baseAdr);
  });

  it("calls onClick when Enter is pressed on the row", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderRow(baseAdr, onClick);
    const row = screen.getByRole("button", { name: /open adr ADR-001/i });
    row.focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("calls onClick when Space is pressed on the row", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderRow(baseAdr, onClick);
    const row = screen.getByRole("button", { name: /open adr ADR-001/i });
    row.focus();
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

// ─── Accessibility ─────────────────────────────────────────────────────────────

describe("ADRRow — accessibility", () => {
  it("renders as a <tr> element", () => {
    renderRow();
    expect(document.querySelector("tr")).not.toBeNull();
  });

  it("has role=button with an accessible label", () => {
    renderRow();
    expect(
      screen.getByRole("button", { name: /open adr ADR-001: Use React for the frontend/i })
    ).toBeInTheDocument();
  });

  it("is keyboard focusable (tabIndex=0)", () => {
    renderRow();
    const row = screen.getByRole("button", { name: /open adr ADR-001/i });
    expect(row.getAttribute("tabIndex")).toBe("0");
  });

  it("status badge uses text label, not color alone", () => {
    renderRow({ ...baseAdr, status: "accepted" });
    // The aria-label on the badge provides a text alternative to color
    const badge = screen.getByLabelText(/status: accepted/i);
    expect(badge.textContent).toBe("Accepted");
  });
});
