// Purpose: Unit and axe-core accessibility tests for Badge and AppShell components.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../test-a11y.js";
import { AppShell } from "./app-shell.js";
import { Badge } from "./badge.js";

afterEach(() => {
  cleanup();
});

describe("AppShell", () => {
  it("renders landmarks, skip link, and aria-current on the active nav item", () => {
    render(
      <AppShell
        brandName="SEEBOARD"
        tenantName="Acme Support"
        pageTitle="Tickets"
        navItems={[
          { id: "dashboard", label: "Dashboard", href: "/acme/dashboard", active: false },
          { id: "tickets", label: "Tickets", href: "/acme/tickets", active: true },
        ]}
        topbarSlot={<Badge tone="accent">Manager</Badge>}
      >
        <p>Ticket rows go here</p>
      </AppShell>,
    );

    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("heading", { level: 1, name: "Tickets" })).toBeInTheDocument();

    const activeLink = screen.getByRole("link", { name: "Tickets" });
    expect(activeLink).toHaveAttribute("aria-current", "page");
  });

  it("opens mobile drawer and closes on Escape key", () => {
    render(
      <AppShell
        brandName="SEEBOARD"
        tenantName="Acme Support"
        pageTitle="Dashboard"
        navItems={[{ id: "dashboard", label: "Dashboard", href: "/acme/dashboard", active: true }]}
      >
        <p>Content</p>
      </AppShell>,
    );

    const openBtn = screen.getByRole("button", { name: "Open navigation menu" });
    expect(openBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(openBtn);
    expect(screen.getByRole("dialog", { name: "Navigation menu" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Navigation menu" })).not.toBeInTheDocument();
  });

  it("has zero axe-core accessibility violations", async () => {
    const { container } = render(
      <AppShell
        brandName="SEEBOARD"
        tenantName="Acme Support"
        pageTitle="Dashboard"
        navItems={[
          { id: "dashboard", label: "Dashboard", href: "/acme/dashboard", active: true },
          { id: "tickets", label: "Tickets", href: "/acme/tickets", active: false },
        ]}
        topbarSlot={
          <Badge tone="accent" leadingDot>
            Manager
          </Badge>
        }
      >
        <p>Main view</p>
      </AppShell>,
    );

    await expectNoA11yViolations(container);
  });
});
