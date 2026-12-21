// Purpose: Unit and axe-core accessibility tests for @seeboard/ui Modal dialog and focus trap.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../test-a11y.js";
import { Button } from "./button.js";
import { Modal } from "./modal.js";

afterEach(() => {
  cleanup();
});

describe("Modal", () => {
  it("renders accessible dialog, traps focus, and closes on Escape or close button", () => {
    const onOpenChange = vi.fn();
    render(
      <Modal
        open
        onOpenChange={onOpenChange}
        title="Invite member"
        description="Assign a workspace role"
      >
        <Button variant="primary">Confirm</Button>
      </Modal>,
    );

    const dialog = screen.getByRole("dialog", { name: "Invite member" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const closeBtn = screen.getByRole("button", { name: "Close dialog" });
    const confirmBtn = screen.getByRole("button", { name: "Confirm" });
    expect(closeBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(confirmBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: "Tab" });
    expect(closeBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);

    fireEvent.click(closeBtn);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("has zero axe-core accessibility violations", async () => {
    const { container } = render(
      <Modal open onOpenChange={() => {}} title="Invite member" description="Assign a role">
        <Button variant="primary">Save</Button>
      </Modal>,
    );

    await expectNoA11yViolations(container);
  });
});
