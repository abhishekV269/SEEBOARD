// Purpose: Unit and axe-core accessibility tests for the @seeboard/ui Button component.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../test-a11y.js";
import { Button } from "./button.js";

afterEach(() => {
  cleanup();
});

describe("Button", () => {
  it("renders accessible button text and fires click handler", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>View as table</Button>);

    const button = screen.getByRole("button", { name: "View as table" });
    expect(button).toHaveAttribute("type", "button");
    expect(button.className).toContain("min-h-touch");

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disables interaction and sets aria-busy when loading", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Syncing
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Syncing" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");

    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("has zero axe-core accessibility violations across variants", async () => {
    const { container } = render(
      <div>
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button disabled>Disabled</Button>
      </div>,
    );

    await expectNoA11yViolations(container);
  });
});
