// Purpose: Storybook stories for ChartCard demonstrating chart vs accessible table toggle.
import type { Meta, StoryObj } from "@storybook/react";
import { ChartCard } from "./chart-card.js";

const meta: Meta<typeof ChartCard> = {
  title: "Components/ChartCard",
  component: ChartCard,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof ChartCard>;

const sampleTable = (
  <table className="w-full border-collapse text-left text-sm">
    <caption className="sr-only">Daily ticket volume</caption>
    <thead>
      <tr className="border-b border-border text-xs uppercase text-ink-secondary">
        <th scope="col" className="py-2 pr-4">
          Date
        </th>
        <th scope="col" className="py-2 pr-4">
          Tickets
        </th>
        <th scope="col" className="py-2">
          Notes
        </th>
      </tr>
    </thead>
    <tbody className="divide-y divide-border">
      <tr>
        <td className="py-2 pr-4">2026-11-05</td>
        <td className="py-2 pr-4 tabular-nums">19</td>
        <td className="py-2">Normal weekday</td>
      </tr>
      <tr>
        <td className="py-2 pr-4">2026-11-06</td>
        <td className="py-2 pr-4 tabular-nums">47</td>
        <td className="py-2">Outage spike</td>
      </tr>
    </tbody>
  </table>
);

export const ChartDefault: Story = {
  args: {
    title: "Ticket Volume Trend",
    summary: "Daily incoming tickets over the last 90 days.",
    annotationLabel: "Outage spike: 2026-11-06 (47 tickets)",
    chart: (
      <div className="flex h-[260px] items-center justify-center rounded-control border border-dashed border-border bg-ground text-sm text-ink-secondary">
        Chart slot (Recharts renders here in app)
      </div>
    ),
    tableFallback: sampleTable,
  },
};

export const TableFallbackActive: Story = {
  args: {
    ...ChartDefault.args,
    defaultShowTable: true,
  },
};
