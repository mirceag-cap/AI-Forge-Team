import { render, screen } from "@testing-library/react";
import ModelBadge from "./ModelBadge";

describe("ModelBadge", () => {
  it("renders the label 'opus' for the opus model", () => {
    render(<ModelBadge model="opus" />);
    expect(screen.getByText("opus")).toBeInTheDocument();
  });

  it("renders the label 'sonnet' for the sonnet model", () => {
    render(<ModelBadge model="sonnet" />);
    expect(screen.getByText("sonnet")).toBeInTheDocument();
  });

  it("renders the label 'haiku' for the haiku model", () => {
    render(<ModelBadge model="haiku" />);
    expect(screen.getByText("haiku")).toBeInTheDocument();
  });

  it("applies purple color classes for opus", () => {
    const { container } = render(<ModelBadge model="opus" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/purple/);
  });

  it("applies blue color classes for sonnet", () => {
    const { container } = render(<ModelBadge model="sonnet" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/blue/);
  });

  it("applies green color classes for haiku", () => {
    const { container } = render(<ModelBadge model="haiku" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/green/);
  });

  it("renders an unknown model string as its own label", () => {
    render(<ModelBadge model="gpt-4" />);
    expect(screen.getByText("gpt-4")).toBeInTheDocument();
  });

  it("includes an aria-label describing the model", () => {
    render(<ModelBadge model="sonnet" />);
    expect(screen.getByLabelText(/model: sonnet/i)).toBeInTheDocument();
  });

  it("renders as an inline span element", () => {
    const { container } = render(<ModelBadge model="haiku" />);
    expect(container.firstChild?.nodeName).toBe("SPAN");
  });

  it("accepts an additional className and merges it", () => {
    const { container } = render(
      <ModelBadge model="opus" className="my-custom-class" />
    );
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toMatch(/my-custom-class/);
  });
});
