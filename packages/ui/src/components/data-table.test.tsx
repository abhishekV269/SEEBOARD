// Purpose: Unit and axe-core accessibility tests for DataTable sorting, pagination, and semantics.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../test-a11y.js";
import { Badge } from "./badge.js";
import { DataTable, type DataTableColumn } from "./data-table.js";

afterEach(() => {
  cleanup();
});

interface Row {
  id: string;
  subject: string;
  status: string;
}

const columns: DataTableColumn<Row>[] = [
  { id: "subject", header: "Subject", sortable: true, sortKey: "createdAt", cell: (r) => r.subject },
  {
    id: "status",
    header: "Status",
    sortable: true,
    cell: (r) => (
      <Badge tone="info" leadingDot>
        {r.status}
      </Badge>
    ),
  },
];

describe("DataTable", () => {
  it("renders accessible table headers, aria-sort, and triggers sort/pagination callbacks", () => {
    const onSortChange = vi.fn();
    const onPageChange = vi.fn();

    render(
      <DataTable
        caption="Tickets list"
        columns={columns}
        data={[{ id: "t1", subject: "API spike", status: "open" }]}
        sortBy="createdAt"
        sortDir="desc"
        onSortChange={onSortChange}
        pagination={{ page: 2, pageSize: 25, total: 80, onPageChange }}
      />,
    );

    const subjectHeader = screen.getByRole("columnheader", { name: /Subject/i });
    expect(subjectHeader).toHaveAttribute("aria-sort", "descending");

    fireEvent.click(screen.getByRole("button", { name: /Subject/i }));
    expect(onSortChange).toHaveBeenCalledWith("createdAt", "asc");

    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("renders empty message when data array is empty", () => {
    render(
      <DataTable
        caption="Tickets list"
        columns={columns}
        data={[]}
        emptyMessage="No tickets found"
      />,
    );

    expect(screen.getByText("No tickets found")).toBeInTheDocument();
  });

  it("has zero axe-core accessibility violations", async () => {
    const { container } = render(
      <DataTable
        caption="Tickets list"
        columns={columns}
        data={[{ id: "t1", subject: "Invoice export error", status: "open" }]}
        sortBy="createdAt"
        sortDir="desc"
        onSortChange={() => {}}
        pagination={{ page: 1, pageSize: 25, total: 1, onPageChange: () => {} }}
      />,
    );

    await expectNoA11yViolations(container);
  });
});
