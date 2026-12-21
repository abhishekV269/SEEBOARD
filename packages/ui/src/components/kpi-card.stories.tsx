// Purpose: Storybook stories for KpiCard showing arrow+text deltas across sentiments.
import type { Meta, StoryObj } from "@storybook/react";
import { KpiCard } from "./kpi-card.js";

const meta: Meta<typeof KpiCard> = {
  title: "Components/KpiCard",
  component: KpiCard,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof KpiCard>;

export const Default: Story = {
  args: {
    label: "SLA Met",
    value: "91.4%",
    helperText: "Resolved within priority SLA target",
    delta: {
      label: "+2.1% vs prior period",
      direction: "up",
      sentiment: "positive",
    },
  },
};

export const GridOverview: Story = {
  render: () => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Tickets Received"
        value="1,482"
        delta={{ label: "+14% vs prior", direction: "up", sentiment: "neutral" }}
      />
      <KpiCard
        label="Median First Response"
        value="28m"
        delta={{ label: "-6m faster", direction: "down", sentiment: "positive" }}
      />
      <KpiCard
        label="SLA Met"
        value="91.4%"
        delta={{ label: "-1.8% vs prior", direction: "down", sentiment: "negative" }}
      />
      <KpiCard
        label="CSAT"
        value="4.4 / 5"
        delta={{ label: "Steady", direction: "flat", sentiment: "neutral" }}
      />
    </div>
  ),
};
