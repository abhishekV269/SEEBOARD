// Purpose: Unit and axe-core accessibility tests for DemoAccountsDropdown keyboard toggle, Escape focus return, and polite announcements.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../test-a11y.js";
import { DemoAccountsDropdown, type DemoAccountItem } from "./demo-accounts-dropdown.js";

afterEach(() => {
  cleanup();
});

const sampleItems: DemoAccountItem[] = [
  {
    id: "usr-1",
    tenantName: "Acme Support",
    email: "admin@acme.demo",
    roleLabel: "Admin",
    roleTone: "accent",
  },
  {
    id: "usr-2",
    tenantName: "Acme Support",
    email: "manager@acme.demo",
    roleLabel: "Manager",
    roleTone: "info",
  },
];

describe("DemoAccountsDropdown", () => {
  it("starts collapsed, toggles with click, closes on Escape restoring focus, and selects an account", () => {
    const onSelect = vi.fn();
    render(
      <DemoAccountsDropdown
        title="Demo accounts"
        hint="(password: seeboard-demo)"
        items={sampleItems}
        onSelect={onSelect}
        liveAnnouncement="Filled with manager@acme.demo"
      />,
    );

    const trigger = screen.getByRole("button", { name: /Demo accounts/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /manager@acme\.demo/i })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const managerBtn = screen.getByRole("button", { name: /manager@acme\.demo/i });
    expect(managerBtn).toBeVisible();

    managerBtn.focus();
    fireEvent.keyDown(managerBtn, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: /manager@acme\.demo/i }));
    expect(onSelect).toHaveBeenCalledWith("manager@acme.demo");
    expect(screen.getByText("Filled with manager@acme.demo")).toHaveAttribute("aria-live", "polite");
  });

  it("has zero axe-core violations when collapsed and expanded", async () => {
    const { container, rerender } = render(
      <DemoAccountsDropdown
        title="Demo accounts"
        items={sampleItems}
        onSelect={() => {}}
      />,
    );
    await expectNoA11yViolations(container);

    rerender(
      <DemoAccountsDropdown
        title="Demo accounts"
        items={sampleItems}
        onSelect={() => {}}
        defaultOpen
      />,
    );
    await expectNoA11yViolations(container);
  });
});
