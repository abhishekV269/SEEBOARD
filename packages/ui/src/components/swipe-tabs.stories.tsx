// Purpose: Storybook stories for SwipeTabs demonstrating floating glass pill switcher and sideways sections.
import type { Meta, StoryObj } from "@storybook/react";
import { SwipeTabs } from "./swipe-tabs.js";

const meta: Meta<typeof SwipeTabs> = {
  title: "Components/SwipeTabs",
  component: SwipeTabs,
  tags: ["autodocs"],
  args: {
    ariaLabel: "Dashboard sections",
    tabs: [
      {
        id: "volume",
        label: "Ticket Volume",
        content: (
          <div className="rounded-card border border-border-glass bg-glass p-6 backdrop-blur-md">
            <h2 className="text-base font-semibold text-ink">Ticket Volume Trend</h2>
            <p className="mt-1 text-sm text-ink-secondary">Daily incoming tickets chart panel.</p>
          </div>
        ),
      },
      {
        id: "sla",
        label: "Agent SLA",
        content: (
          <div className="rounded-card border border-border-glass bg-glass p-6 backdrop-blur-md">
            <h2 className="text-base font-semibold text-ink">Agent SLA Performance</h2>
            <p className="mt-1 text-sm text-ink-secondary">Compliance breakdown panel.</p>
          </div>
        ),
      },
      {
        id: "recent",
        label: "Recent Tickets",
        content: (
          <div className="rounded-card border border-border-glass bg-glass p-6 backdrop-blur-md">
            <h2 className="text-base font-semibold text-ink">Recent Tickets</h2>
            <p className="mt-1 text-sm text-ink-secondary">Latest workspace tickets panel.</p>
          </div>
        ),
      },
    ],
  },
};

export default meta;
type Story = StoryObj<typeof SwipeTabs>;

export const Default: Story = {};

export const WithOverviewDefault: Story = {
  args: {
    overviewAriaLabel: "Key performance indicators",
    overviewBackLabel: "Overview",
    overviewContent: (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-card border border-border-glass bg-glass p-5 backdrop-blur-md">
          <p className="text-xs font-medium text-ink-secondary">Tickets Received</p>
          <p className="mt-2 text-2xl font-bold text-ink">1,472</p>
        </div>
        <div className="rounded-card border border-border-glass bg-glass p-5 backdrop-blur-md">
          <p className="text-xs font-medium text-ink-secondary">Median First Response</p>
          <p className="mt-2 text-2xl font-bold text-ink">50 m</p>
        </div>
      </div>
    ),
  },
};
