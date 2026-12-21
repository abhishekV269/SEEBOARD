// Purpose: Storybook stories for @seeboard/ui Modal dialog component.
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button.js";
import { Modal } from "./modal.js";

const meta: Meta<typeof Modal> = {
  title: "Components/Modal",
  component: Modal,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof Modal>;

export const OpenDialog: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    title: "Invite team member",
    description: "Grant access to SEEBOARD analytics for your workspace.",
    children: (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-ink-secondary">Form fields render inside the dialog body.</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary">Cancel</Button>
          <Button variant="primary">Send invite</Button>
        </div>
      </div>
    ),
  },
};
