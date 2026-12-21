// Purpose: Storybook stories documenting Badge semantic tones with text/dot signals.
import type { Meta, StoryObj } from "@storybook/react";
import { Badge } from "./badge.js";

const meta: Meta<typeof Badge> = {
  title: "Components/Badge",
  component: Badge,
  tags: ["autodocs"],
  args: {
    children: "Manager",
    tone: "accent",
    leadingDot: true,
  },
};

export default meta;
type Story = StoryObj<typeof Badge>;

export const RoleBadge: Story = {};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2 rounded-card bg-surface p-6">
      <Badge tone="neutral" leadingDot>
        Viewer
      </Badge>
      <Badge tone="accent" leadingDot>
        Manager
      </Badge>
      <Badge tone="success" leadingDot>
        Resolved
      </Badge>
      <Badge tone="warning" leadingDot>
        Pending
      </Badge>
      <Badge tone="danger" leadingDot>
        Urgent
      </Badge>
      <Badge tone="info" leadingDot>
        Open
      </Badge>
    </div>
  ),
};
