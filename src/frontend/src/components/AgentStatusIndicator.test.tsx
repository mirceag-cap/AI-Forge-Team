import { render, screen } from "@testing-library/react";
import AgentStatusIndicator from "./AgentStatusIndicator";

describe("AgentStatusIndicator — labels", () => {
  it("shows 'Working' label for active status", () => {
    render(<AgentStatusIndicator status="active" />);
    expect(screen.getByText("Working")).toBeInTheDocument();
  });

  it("shows 'Idle' label for idle status", () => {
    render(<AgentStatusIndicator status="idle" />);
    expect(screen.getByText("Idle")).toBeInTheDocument();
  });

  it("shows 'Blocked' label for blocked status", () => {
    render(<AgentStatusIndicator status="blocked" />);
    expect(screen.getByText("Blocked")).toBeInTheDocument();
  });
});

describe("AgentStatusIndicator — accessibility", () => {
  it("includes an aria-label describing the status for active", () => {
    render(<AgentStatusIndicator status="active" />);
    expect(screen.getByLabelText(/status: working/i)).toBeInTheDocument();
  });

  it("includes an aria-label describing the status for idle", () => {
    render(<AgentStatusIndicator status="idle" />);
    expect(screen.getByLabelText(/status: idle/i)).toBeInTheDocument();
  });

  it("includes an aria-label describing the status for blocked", () => {
    render(<AgentStatusIndicator status="blocked" />);
    expect(screen.getByLabelText(/status: blocked/i)).toBeInTheDocument();
  });

  it("dot element is aria-hidden so color is not the only signal", () => {
    const { container } = render(<AgentStatusIndicator status="active" />);
    // The inner dot spans are aria-hidden — aria-label on wrapper carries meaning
    const hiddenSpans = container.querySelectorAll('[aria-hidden="true"]');
    expect(hiddenSpans.length).toBeGreaterThan(0);
  });
});

describe("AgentStatusIndicator — animation", () => {
  it("renders a ping animation element for active status", () => {
    const { container } = render(<AgentStatusIndicator status="active" />);
    const pingEl = container.querySelector(".animate-ping");
    expect(pingEl).not.toBeNull();
  });

  it("does not render a ping animation element for idle status", () => {
    const { container } = render(<AgentStatusIndicator status="idle" />);
    const pingEl = container.querySelector(".animate-ping");
    expect(pingEl).toBeNull();
  });

  it("does not render a ping animation element for blocked status", () => {
    const { container } = render(<AgentStatusIndicator status="blocked" />);
    const pingEl = container.querySelector(".animate-ping");
    expect(pingEl).toBeNull();
  });
});

describe("AgentStatusIndicator — colors", () => {
  it("applies green color class for active status", () => {
    const { container } = render(<AgentStatusIndicator status="active" />);
    const greenEl = container.querySelector(".bg-green-500");
    expect(greenEl).not.toBeNull();
  });

  it("applies red color class for blocked status", () => {
    const { container } = render(<AgentStatusIndicator status="blocked" />);
    const redEl = container.querySelector(".bg-red-500");
    expect(redEl).not.toBeNull();
  });
});
