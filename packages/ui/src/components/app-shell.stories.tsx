// Purpose: Storybook stories for the responsive SEEBOARD AppShell layout.
import type { Meta, StoryObj } from "@storybook/react";
import { AppShell } from "./app-shell.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";

const meta: Meta<typeof AppShell> = {
  title: "Layout/AppShell",
  component: AppShell,
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof AppShell>;

export const ManagerWorkspace: Story = {
  args: {
    brandName: "SEEBOARD",
    tenantName: "Acme Support",
    pageTitle: "Dashboard",
    navItems: [
      { id: "dashboard", label: "Dashboard", href: "#dashboard", active: true },
      { id: "tickets", label: "Tickets", href: "#tickets", active: false },
      { id: "settings", label: "Settings", href: "#settings", active: false },
    ],
    topbarSlot: (
      <>
        <Badge tone="accent" leadingDot>
          Manager
        </Badge>
        <Button variant="secondary" size="md">
          Export
        </Button>
      </>
    ),
    children: (
      <div className="rounded-card border border-border bg-surface p-6">
        <p className="text-sm text-ink-secondary">Dashboard content slot</p>
      </div>
    ),
  },
};
