// Purpose: Storybook stories documenting Button variants, sizes, states, and accessibility.
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button.js";

const meta: Meta<typeof Button> = {
  title: "Components/Button",
  component: Button,
  tags: ["autodocs"],
  args: {
    children: "Export Report",
    variant: "primary",
    size: "md",
    disabled: false,
    loading: false,
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "ghost", "danger"],
    },
    size: {
      control: "select",
      options: ["md", "lg"],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {};

export const Secondary: Story = {
  args: {
    variant: "secondary",
    children: "View as table",
  },
};

export const Ghost: Story = {
  args: {
    variant: "ghost",
    children: "Reset filters",
  },
};

export const Danger: Story = {
  args: {
    variant: "danger",
    children: "Revoke access",
  },
};

export const Large: Story = {
  args: {
    size: "lg",
    children: "Create workspace",
  },
};

export const Loading: Story = {
  args: {
    loading: true,
    children: "Syncing tickets",
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    children: "Admin only",
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3 rounded-card bg-surface p-6">
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="danger">Danger</Button>
      <Button variant="primary" loading>
        Loading
      </Button>
      <Button variant="secondary" disabled>
        Disabled
      </Button>
    </div>
  ),
};
