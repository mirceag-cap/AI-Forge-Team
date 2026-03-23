import { render, screen } from "@testing-library/react";
import TypeBadge from "./TypeBadge";

describe("TypeBadge — label text", () => {
  it("renders 'blocker' for type=blocker", () => {
    render(<TypeBadge type="blocker" />);
    expect(screen.getByText("blocker")).toBeInTheDocument();
  });

  it("renders 'question' for type=question", () => {
    render(<TypeBadge type="question" />);
    expect(screen.getByText("question")).toBeInTheDocument();
  });

  it("renders 'handoff' for type=handoff", () => {
    render(<TypeBadge type="handoff" />);
    expect(screen.getByText("handoff")).toBeInTheDocument();
  });

  it("renders 'status update' for type=status_update", () => {
    render(<TypeBadge type="status_update" />);
    expect(screen.getByText("status update")).toBeInTheDocument();
  });
});

describe("TypeBadge — color CSS classes", () => {
  it("applies red color classes for type=blocker", () => {
    const { container } = render(<TypeBadge type="blocker" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/red/);
  });

  it("applies yellow color classes for type=question", () => {
    const { container } = render(<TypeBadge type="question" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/yellow/);
  });

  it("applies green color classes for type=handoff", () => {
    const { container } = render(<TypeBadge type="handoff" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/green/);
  });

  it("applies gray color classes for type=status_update", () => {
    const { container } = render(<TypeBadge type="status_update" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/zinc/);
  });
});

describe("TypeBadge — accessibility", () => {
  it("has an aria-label describing the message type for blocker", () => {
    render(<TypeBadge type="blocker" />);
    expect(screen.getByLabelText(/message type: blocker/i)).toBeInTheDocument();
  });

  it("has an aria-label describing the message type for question", () => {
    render(<TypeBadge type="question" />);
    expect(screen.getByLabelText(/message type: question/i)).toBeInTheDocument();
  });

  it("has an aria-label describing the message type for handoff", () => {
    render(<TypeBadge type="handoff" />);
    expect(screen.getByLabelText(/message type: handoff/i)).toBeInTheDocument();
  });

  it("has an aria-label describing the message type for status_update", () => {
    render(<TypeBadge type="status_update" />);
    expect(
      screen.getByLabelText(/message type: status update/i)
    ).toBeInTheDocument();
  });
});

describe("TypeBadge — rendering", () => {
  it("renders as an inline <span> element", () => {
    const { container } = render(<TypeBadge type="handoff" />);
    expect(container.firstChild?.nodeName).toBe("SPAN");
  });

  it("accepts an additional className and merges it", () => {
    const { container } = render(
      <TypeBadge type="blocker" className="my-extra-class" />
    );
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/my-extra-class/);
  });
});
