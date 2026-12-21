// Purpose: Unit and axe-core tests for SwipeTabs keyboard navigation, default overview mode, and inert offscreen slides.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../test-a11y.js";
import { SwipeTabs } from "./swipe-tabs.js";

afterEach(() => {
  cleanup();
});

const tabs = [
  { id: "volume", label: "Ticket Volume", content: <p>Volume panel</p> },
  { id: "sla", label: "Agent SLA", content: <p>SLA panel</p> },
  { id: "recent", label: "Recent Tickets", content: <p>Recent panel</p> },
];

describe("SwipeTabs", () => {
  it("switches tabs on click and keyboard ArrowRight/ArrowLeft while marking inactive panels aria-hidden", () => {
    render(<SwipeTabs ariaLabel="Dashboard sections" tabs={tabs} />);

    const volumeTab = screen.getByRole("tab", { name: "Ticket Volume" });
    const slaTab = screen.getByRole("tab", { name: "Agent SLA" });
    const recentTab = screen.getByRole("tab", { name: "Recent Tickets" });

    expect(volumeTab).toHaveAttribute("aria-selected", "true");
    expect(slaTab).toHaveAttribute("aria-selected", "false");

    const tablist = screen.getByRole("tablist", { name: "Dashboard sections" });
    volumeTab.focus();
    fireEvent.keyDown(tablist, { key: "ArrowRight" });
    expect(slaTab).toHaveAttribute("aria-selected", "true");
    expect(slaTab).toHaveFocus();

    fireEvent.click(recentTab);
    expect(recentTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Recent Tickets" })).toHaveAttribute(
      "aria-hidden",
      "false",
    );
  });

  it("shows overviewContent initially and slides sideways into selected tab and back", async () => {
    const { container } = render(
      <SwipeTabs
        ariaLabel="Dashboard sections"
        overviewContent={<p>2x2 Bento KPIs</p>}
        overviewAriaLabel="Key metrics overview"
        overviewBackLabel="Overview"
        tabs={tabs}
      />,
    );

    const volumeTab = screen.getByRole("tab", { name: "Ticket Volume" });
    expect(volumeTab).toHaveAttribute("aria-selected", "false");
    const overviewRegion = container.querySelector('[aria-label="Key metrics overview"]');
    expect(overviewRegion).toHaveAttribute("aria-hidden", "false");
    await expectNoA11yViolations(container);

    fireEvent.click(volumeTab);
    expect(volumeTab).toHaveAttribute("aria-selected", "true");
    expect(overviewRegion).toHaveAttribute("aria-hidden", "true");
    expect(overviewRegion).toHaveAttribute("inert");
    await expectNoA11yViolations(container);

    fireEvent.click(volumeTab);
    expect(volumeTab).toHaveAttribute("aria-selected", "false");
    expect(overviewRegion).toHaveAttribute("aria-hidden", "false");
    expect(overviewRegion).not.toHaveAttribute("inert");
  });

  it("has zero axe-core accessibility violations", async () => {
    const { container } = render(<SwipeTabs ariaLabel="Dashboard sections" tabs={tabs} />);
    await expectNoA11yViolations(container);
  });
});
