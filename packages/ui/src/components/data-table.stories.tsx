// Purpose: Storybook stories for @seeboard/ui DataTable component.
import type { Meta, StoryObj } from "@storybook/react";
import { Badge } from "./badge.js";
import { DataTable, type DataTableColumn } from "./data-table.js";

interface SampleTicket {
  id: string;
  subject: string;
  status: "open" | "pending" | "resolved" | "reopened";
  priority: "low" | "normal" | "high" | "urgent";
  assignee: string;
}

const columns: DataTableColumn<SampleTicket>[] = [
  { id: "subject", header: "Subject", sortable: true, cell: (row) => row.subject },
  {
    id: "status",
    header: "Status",
    sortable: true,
    cell: (row) => (
      <Badge tone={row.status === "resolved" ? "success" : "info"} leadingDot>
        {row.status}
      </Badge>
    ),
  },
  {
    id: "priority",
    header: "Priority",
    sortable: true,
    cell: (row) => (
      <Badge tone={row.priority === "urgent" ? "danger" : "neutral"}>{row.priority}</Badge>
    ),
  },
  { id: "assignee", header: "Assignee", cell: (row) => row.assignee },
];

const sampleRows: SampleTicket[] = [
  {
    id: "1",
    subject: "SSO SAML callback returning 403 error",
    status: "open",
    priority: "urgent",
    assignee: "Maya Lin",
  },
  {
    id: "2",
    subject: "Unable to export monthly invoice PDF",
    status: "resolved",
    priority: "normal",
    assignee: "Jordan Patel",
  },
  {
    id: "3",
    subject: "Webhook retries delayed beyond 15 minutes",
    status: "pending",
    priority: "high",
    assignee: "Unassigned",
  },
];

const meta: Meta<typeof DataTable<SampleTicket>> = {
  title: "Components/DataTable",
  component: DataTable,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof DataTable<SampleTicket>>;

export const Default: Story = {
  args: {
    caption: "Support tickets",
    columns,
    data: sampleRows,
    sortBy: "status",
    sortDir: "desc",
    onSortChange: () => {},
    pagination: {
      page: 1,
      pageSize: 25,
      total: 142,
      onPageChange: () => {},
    },
  },
};

export const Empty: Story = {
  args: {
    caption: "Support tickets",
    columns,
    data: [],
    emptyMessage: "No tickets match the active filters.",
    pagination: {
      page: 1,
      pageSize: 25,
      total: 0,
      onPageChange: () => {},
    },
  },
};
