import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ADRDrawer from "./ADRDrawer";
import type { ADR } from "@/lib/types";

const baseAdr: ADR = {
  id: "ADR-003",
  title: "Use Tailwind CSS for styling",
  status: "accepted",
  date: "2026-03-10",
  ticket: "TICKET-009",
  body: "## Decision\n\nWe chose Tailwind CSS.\n\n```ts\nconst x = 1;\n```\n",
};

function renderDrawer(
  overrides: {
    adr?: ADR | null;
    open?: boolean;
    onClose?: () => void;
  } = {}
) {
  const adr =
    overrides.adr === null
      ? null
      : overrides.adr !== undefined
      ? overrides.adr
      : baseAdr;
  const onClose = overrides.onClose ?? vi.fn();
  const open = overrides.open ?? true;
  return {
    onClose,
    ...render(
      <MemoryRouter>
        <ADRDrawer adr={adr} open={open} onClose={onClose} />
      </MemoryRouter>
    ),
  };
}

// ─── Null / closed rendering ───────────────────────────────────────────────────

describe("ADRDrawer — renders nothing for null ADR", () => {
  it("renders nothing when adr is null", () => {
    const { container } = renderDrawer({ adr: null });
    expect(container.firstChild).toBeNull();
  });
});

// ─── Header content ────────────────────────────────────────────────────────────

describe("ADRDrawer — header", () => {
  it("shows the ADR title in the heading", () => {
    renderDrawer();
    expect(screen.getByText("Use Tailwind CSS for styling")).toBeInTheDocument();
  });

  it("shows the ADR ID", () => {
    renderDrawer();
    expect(screen.getByText("ADR-003")).toBeInTheDocument();
  });

  it("shows the status badge", () => {
    renderDrawer();
    expect(screen.getByLabelText(/status: accepted/i)).toBeInTheDocument();
  });

  it("shows the date as a <time> element", () => {
    renderDrawer();
    const timeEl = document.querySelector("time");
    expect(timeEl).not.toBeNull();
    expect(timeEl?.getAttribute("dateTime")).toBe("2026-03-10");
  });
});

// ─── Status badge colors ───────────────────────────────────────────────────────

describe("ADRDrawer — status badge styling", () => {
  it("applies green styling for accepted", () => {
    renderDrawer({ adr: { ...baseAdr, status: "accepted" } });
    expect(screen.getByLabelText(/status: accepted/i).className).toMatch(/green/);
  });

  it("applies blue styling for proposed", () => {
    renderDrawer({ adr: { ...baseAdr, status: "proposed" } });
    expect(screen.getByLabelText(/status: proposed/i).className).toMatch(/blue/);
  });

  it("applies orange styling for superseded", () => {
    renderDrawer({ adr: { ...baseAdr, status: "superseded" } });
    expect(screen.getByLabelText(/status: superseded/i).className).toMatch(/orange/);
  });

  it("applies gray styling for deprecated", () => {
    renderDrawer({ adr: { ...baseAdr, status: "deprecated" } });
    expect(screen.getByLabelText(/status: deprecated/i).className).toMatch(/zinc/);
  });
});

// ─── Related ticket link ───────────────────────────────────────────────────────

describe("ADRDrawer — related ticket", () => {
  it("shows a link to the related ticket", () => {
    renderDrawer();
    const link = screen.getByRole("link", { name: /open ticket TICKET-009/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/board?ticket=TICKET-009");
  });

  it("does not show the related ticket section when ticket is null", () => {
    renderDrawer({ adr: { ...baseAdr, ticket: null } });
    expect(screen.queryByText(/related ticket/i)).not.toBeInTheDocument();
  });

  it("shows the ticket ID as link text", () => {
    renderDrawer();
    const link = screen.getByRole("link", { name: /open ticket TICKET-009/i });
    expect(link.textContent).toContain("TICKET-009");
  });
});

// ─── Markdown body rendering ───────────────────────────────────────────────────

describe("ADRDrawer — markdown body", () => {
  it("renders the decision record section heading", () => {
    renderDrawer();
    expect(screen.getByText(/decision record/i)).toBeInTheDocument();
  });

  it("renders markdown content — heading text appears", () => {
    renderDrawer();
    // The ## Decision heading from markdown becomes visible text
    expect(screen.getByText("Decision")).toBeInTheDocument();
  });

  it("renders prose text from the markdown body", () => {
    renderDrawer();
    expect(screen.getByText(/we chose tailwind css/i)).toBeInTheDocument();
  });

  it("renders a code block from markdown", () => {
    renderDrawer();
    expect(screen.getByText(/const x = 1/i)).toBeInTheDocument();
  });

  it("wraps body in the adr-body test container", () => {
    renderDrawer();
    expect(document.querySelector("[data-testid='adr-body']")).not.toBeNull();
  });
});

// ─── Close / dismiss ───────────────────────────────────────────────────────────

describe("ADRDrawer — closing", () => {
  it("calls onClose when the close button is clicked", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();
    const closeBtn = screen.getByRole("button", { name: /close adr drawer/i });
    await user.click(closeBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the overlay is clicked", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();
    const overlays = document.querySelectorAll("[aria-hidden='true']");
    const backdrop = Array.from(overlays).find(
      (el) => el.tagName === "DIV"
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

// ─── Accessibility ─────────────────────────────────────────────────────────────

describe("ADRDrawer — accessibility", () => {
  it("has role=dialog on the panel", () => {
    renderDrawer();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("has aria-modal=true", () => {
    renderDrawer();
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
  });

  it("is labelled by the ADR title heading", () => {
    renderDrawer();
    const dialog = screen.getByRole("dialog");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const heading = document.getElementById(labelledBy!);
    expect(heading?.textContent).toContain("Use Tailwind CSS for styling");
  });

  it("close button has an accessible label", () => {
    renderDrawer();
    expect(
      screen.getByRole("button", { name: /close adr drawer/i })
    ).toBeInTheDocument();
  });

  it("sections have accessible headings", () => {
    renderDrawer();
    expect(screen.getByText(/decision record/i)).toBeInTheDocument();
    expect(screen.getByText(/related ticket/i)).toBeInTheDocument();
  });
});

// ─── Open/closed visual state ──────────────────────────────────────────────────

describe("ADRDrawer — open/closed transform", () => {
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
