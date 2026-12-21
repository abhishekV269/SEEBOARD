// Purpose: Storybook stories for DemoAccountsDropdown covering collapsed default and expanded states.
import type { Meta, StoryObj } from "@storybook/react";
import { DemoAccountsDropdown, type DemoAccountItem } from "./demo-accounts-dropdown.js";

const sampleAccounts: DemoAccountItem[] = [
  {
    id: "usr-acme-admin",
    tenantName: "Acme Support",
    email: "admin@acme.demo",
    roleLabel: "Admin",
    roleTone: "accent",
  },
  {
    id: "usr-acme-manager",
    tenantName: "Acme Support",
    email: "manager@acme.demo",
    roleLabel: "Manager",
    roleTone: "info",
  },
  {
    id: "usr-acme-viewer",
    tenantName: "Acme Support",
    email: "viewer@acme.demo",
    roleLabel: "Viewer",
    roleTone: "neutral",
  },
];

const meta: Meta<typeof DemoAccountsDropdown> = {
  title: "Auth/DemoAccountsDropdown",
  component: DemoAccountsDropdown,
  tags: ["autodocs"],
  args: {
    title: "Demo accounts",
    hint: "(password: seeboard-demo)",
    items: sampleAccounts,
    onSelect: () => {},
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-[420px] bg-surface p-6">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof DemoAccountsDropdown>;

export const CollapsedByDefault: Story = {};

export const Expanded: Story = {
  args: {
    defaultOpen: true,
  },
};
