// Purpose: Storybook stories for WordmarkHeader showing centered arched display typography and optional slots.
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button.js";
import { WordmarkHeader } from "./wordmark-header.js";

const meta: Meta<typeof WordmarkHeader> = {
  title: "Auth/WordmarkHeader",
  component: WordmarkHeader,
  tags: ["autodocs"],
  args: {
    wordmark: "SEEBOARD",
    tagline: "Multi-tenant Support Analytics Workspace",
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-[380px] bg-surface p-6">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof WordmarkHeader>;

export const Default: Story = {};

export const WithLanguageSwitcher: Story = {
  args: {
    topRightSlot: (
      <Button variant="ghost" aria-label="हिन्दी — Switch interface language">
        हिन्दी
      </Button>
    ),
  },
};
