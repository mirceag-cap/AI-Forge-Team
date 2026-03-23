import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ProcessDrawer from "./ProcessDrawer";
import type { Proposal } from "@/lib/types";

const baseRecord: Proposal = {
  id: "PROP-002",
  date: "2026-03-10",
  type: "process",
  affects: "Agent handoff protocol",
  requires_human: false,
  reviewed_at: null,
  body: "## Decision\n\nWe updated the handoff.\n\n```ts\nconst x = 1;\n```\n",
};

function renderDrawer(
  overrides: {
    record?: Proposal | null;
    open?: boolean;
    onClose?: () => void;
    onReviewed?: (id: string, reviewedAt: string) => void;
  } = {}
) {
  const record =
    overrides.record === null
      ? null
      : overrides.record !== undefined
      ? overrides.record
      : baseRecord;
  const onClose = overrides.onClose ?? vi.fn();
  const open = overrides.open ?? true;
  const onReviewed = overrides.onReviewed;
  return {
    onClose,
    onReviewed,
    ...render(
      <MemoryRouter>
        <ProcessDrawer record={record} open={open} onClose={onClose} onReviewed={onReviewed} />
      </MemoryRouter>
    ),
  };
}

// ─── Null / closed rendering ───────────────────────────────────────────────────

describe("ProcessDrawer — renders nothing for null record", () => {
  it("renders nothing when record is null", () => {
    const { container } = renderDrawer({ record: null });
    expect(container.firstChild).toBeNull();
  });
});

// ─── Header content ────────────────────────────────────────────────────────────

describe("ProcessDrawer — header", () => {
  it("shows the affects description as the heading", () => {
    renderDrawer();
    expect(screen.getByText("Agent handoff protocol")).toBeInTheDocument();
  });

  it("shows the record ID", () => {
    renderDrawer();
    expect(screen.getByText("PROP-002")).toBeInTheDocument();
  });

  it("shows the type badge", () => {
    renderDrawer();
    expect(screen.getByLabelText(/type: process/i)).toBeInTheDocument();
  });

  it("shows the date as a <time> element", () => {
    renderDrawer();
    const timeEls = document.querySelectorAll("time");
    const dateTimes = Array.from(timeEls).map((el) => el.getAttribute("dateTime"));
    expect(dateTimes).toContain("2026-03-10");
  });
});

// ─── Type badge colors ─────────────────────────────────────────────────────────

describe("ProcessDrawer — type badge styling", () => {
  it("applies blue styling for process type", () => {
    renderDrawer({ record: { ...baseRecord, type: "process" } });
    expect(screen.getByLabelText(/type: process/i).className).toMatch(/blue/);
  });

  it("applies purple styling for architecture type", () => {
    renderDrawer({ record: { ...baseRecord, type: "architecture" } });
    expect(screen.getByLabelText(/type: architecture/i).className).toMatch(/purple/);
  });

  it("applies gray styling for kb type", () => {
    renderDrawer({ record: { ...baseRecord, type: "kb" } });
    expect(screen.getByLabelText(/type: kb/i).className).toMatch(/zinc/);
  });
});

// ─── Reviewed section ──────────────────────────────────────────────────────────

describe("ProcessDrawer — reviewed section", () => {
  it("shows the reviewed section when reviewed_at is set", () => {
    renderDrawer({
      record: { ...baseRecord, reviewed_at: "2026-03-15T10:00:00" },
    });
    expect(screen.getByText(/reviewed/i)).toBeInTheDocument();
  });

  it("does not show the reviewed section when reviewed_at is null", () => {
    renderDrawer({ record: { ...baseRecord, reviewed_at: null } });
    expect(screen.queryByText(/^reviewed$/i)).not.toBeInTheDocument();
  });

  it("shows the reviewed date as a <time> element with the correct dateTime", () => {
    renderDrawer({
      record: { ...baseRecord, reviewed_at: "2026-03-15T10:00:00" },
    });
    const timeEls = document.querySelectorAll("time");
    const dateTimes = Array.from(timeEls).map((el) => el.getAttribute("dateTime"));
    expect(dateTimes).toContain("2026-03-15T10:00:00");
  });
});

// ─── Markdown body rendering ───────────────────────────────────────────────────

describe("ProcessDrawer — markdown body", () => {
  it("renders the evolution record section heading", () => {
    renderDrawer();
    expect(screen.getByText(/evolution record/i)).toBeInTheDocument();
  });

  it("renders markdown content — heading text appears", () => {
    renderDrawer();
    expect(screen.getByText("Decision")).toBeInTheDocument();
  });

  it("renders prose text from the markdown body", () => {
    renderDrawer();
    expect(screen.getByText(/we updated the handoff/i)).toBeInTheDocument();
  });

  it("renders a code block from markdown", () => {
    renderDrawer();
    expect(screen.getByText(/const x = 1/i)).toBeInTheDocument();
  });

  it("wraps body in the process-body test container", () => {
    renderDrawer();
    expect(document.querySelector("[data-testid='process-body']")).not.toBeNull();
  });
});

// ─── Close / dismiss ───────────────────────────────────────────────────────────

describe("ProcessDrawer — closing", () => {
  it("calls onClose when the close button is clicked", async () => {
    const user = userEvent.setup();
    const { onClose } = renderDrawer();
    const closeBtn = screen.getByRole("button", { name: /close process drawer/i });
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

describe("ProcessDrawer — accessibility", () => {
  it("has role=dialog on the panel", () => {
    renderDrawer();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("has aria-modal=true", () => {
    renderDrawer();
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
  });

  it("is labelled by the affects heading", () => {
    renderDrawer();
    const dialog = screen.getByRole("dialog");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const heading = document.getElementById(labelledBy!);
    expect(heading?.textContent).toContain("Agent handoff protocol");
  });

  it("close button has an accessible label", () => {
    renderDrawer();
    expect(
      screen.getByRole("button", { name: /close process drawer/i })
    ).toBeInTheDocument();
  });

  it("body section has an accessible heading", () => {
    renderDrawer();
    expect(screen.getByText(/evolution record/i)).toBeInTheDocument();
  });
});

// ─── Open/closed visual state ──────────────────────────────────────────────────

describe("ProcessDrawer — open/closed transform", () => {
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

// ─── Mark as reviewed — TICKET-031 ────────────────────────────────────────────

describe("ProcessDrawer — Mark as reviewed button", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("shows the 'Mark as reviewed' button when reviewed_at is null", () => {
    renderDrawer({ record: { ...baseRecord, reviewed_at: null } });
    expect(
      screen.getByRole("button", { name: /mark as reviewed/i })
    ).toBeInTheDocument();
  });

  it("hides the 'Mark as reviewed' button when reviewed_at is already set", () => {
    renderDrawer({
      record: { ...baseRecord, reviewed_at: "2026-03-15T10:00:00" },
    });
    expect(
      screen.queryByRole("button", { name: /mark as reviewed/i })
    ).not.toBeInTheDocument();
  });

  it("shows a loading label and disables the button while the request is in flight", async () => {
    const user = userEvent.setup();
    // Never resolves — keeps request in-flight
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}));

    renderDrawer({ record: { ...baseRecord, reviewed_at: null } });

    const btn = screen.getByRole("button", { name: /mark as reviewed/i });
    await user.click(btn);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /marking as reviewed/i })
      ).toBeDisabled();
    });
  });

  it("calls onReviewed with id and reviewed_at on successful write-back", async () => {
    const user = userEvent.setup();
    const onReviewed = vi.fn();

    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: () =>
        Promise.resolve({
          data: { id: "PROP-002", reviewed_at: "2026-03-22T12:00:00" },
          error: null,
        }),
    } as Response);

    renderDrawer({
      record: { ...baseRecord, reviewed_at: null },
      onReviewed,
    });

    const btn = screen.getByRole("button", { name: /mark as reviewed/i });
    await user.click(btn);

    await waitFor(() => {
      expect(onReviewed).toHaveBeenCalledWith("PROP-002", "2026-03-22T12:00:00");
    });
  });

  it("shows an inline error message when the request fails", async () => {
    const user = userEvent.setup();

    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      json: () => Promise.resolve({ error: "Internal Server Error" }),
    } as Response);

    renderDrawer({ record: { ...baseRecord, reviewed_at: null } });

    const btn = screen.getByRole("button", { name: /mark as reviewed/i });
    await user.click(btn);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Failed to mark as reviewed"
      );
    });
  });

  it("re-enables the button after a failed request", async () => {
    const user = userEvent.setup();

    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      json: () => Promise.resolve({ error: "Internal Server Error" }),
    } as Response);

    renderDrawer({ record: { ...baseRecord, reviewed_at: null } });

    const btn = screen.getByRole("button", { name: /mark as reviewed/i });
    await user.click(btn);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /mark as reviewed/i })
      ).not.toBeDisabled();
    });
  });

  it("resets the error message when a new record is shown in the drawer", async () => {
    const user = userEvent.setup();

    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      json: () => Promise.resolve({ error: "Internal Server Error" }),
    } as Response);

    const { rerender } = renderDrawer({
      record: { ...baseRecord, reviewed_at: null },
    });

    await user.click(screen.getByRole("button", { name: /mark as reviewed/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    // Swap in a new record
    const newRecord: Proposal = {
      ...baseRecord,
      id: "PROP-999",
      affects: "A different record",
      reviewed_at: null,
    };
    rerender(
      <MemoryRouter>
        <ProcessDrawer
          record={newRecord}
          open={true}
          onClose={vi.fn()}
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });
});
