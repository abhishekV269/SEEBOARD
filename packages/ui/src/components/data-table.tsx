// Purpose: Accessible server-driven DataTable powered by TanStack Table with sorting and pagination.
"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useMemo, type ReactNode } from "react";
import { Button } from "./button.js";

export type SortDirection = "asc" | "desc";

export interface DataTableColumn<TData> {
  id: string;
  header: string;
  sortable?: boolean;
  sortKey?: string;
  cell: (row: TData) => ReactNode;
}

export interface DataTablePagination {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}

export interface DataTableLabels {
  showingRange?: (start: number, end: number, total: number) => string;
  pageOf?: (page: number, totalPages: number) => string;
  previous?: string;
  previousAria?: string;
  next?: string;
  nextAria?: string;
}

export interface DataTableProps<TData> {
  columns: ReadonlyArray<DataTableColumn<TData>>;
  data: ReadonlyArray<TData>;
  caption?: string;
  emptyMessage?: string;
  labels?: DataTableLabels;
  getRowId?: (row: TData, index: number) => string;
  sortBy?: string;
  sortDir?: SortDirection;
  onSortChange?: (sortKey: string, nextDir: SortDirection) => void;
  pagination?: DataTablePagination;
}

export function DataTable<TData>({
  columns,
  data,
  caption = "Data table",
  emptyMessage = "No matching records found.",
  labels,
  getRowId,
  sortBy,
  sortDir = "desc",
  onSortChange,
  pagination,
}: DataTableProps<TData>) {
  const columnDefs = useMemo<ColumnDef<TData>[]>(
    () =>
      columns.map((col) => ({
        id: col.id,
        header: () => col.header,
        cell: (ctx) => col.cell(ctx.row.original),
      })),
    [columns],
  );

  const tableData = useMemo(() => [...data], [data]);

  const table = useReactTable({
    data: tableData,
    columns: columnDefs,
    getCoreRowModel: getCoreRowModel(),
    getRowId: getRowId ? (row, index) => getRowId(row, index) : undefined,
    manualSorting: true,
    manualPagination: true,
  });

  const totalPages = pagination
    ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize))
    : 1;
  const startRow =
    pagination && pagination.total > 0
      ? (pagination.page - 1) * pagination.pageSize + 1
      : 0;
  const endRow = pagination
    ? Math.min(pagination.total, pagination.page * pagination.pageSize)
    : data.length;

  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-border bg-ground text-xs font-semibold uppercase tracking-wide text-ink-secondary">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const colMeta = columns.find((c) => c.id === header.column.id);
                  const key = colMeta?.sortKey ?? colMeta?.id ?? header.column.id;
                  const isSorted = Boolean(colMeta?.sortable && sortBy === key);
                  const ariaSort = colMeta?.sortable
                    ? isSorted
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                    : undefined;

                  return (
                    <th key={header.id} scope="col" aria-sort={ariaSort} className="px-4 py-2">
                      {colMeta?.sortable && onSortChange ? (
                        <button
                          type="button"
                          onClick={() => {
                            const nextDir: SortDirection =
                              isSorted && sortDir === "desc" ? "asc" : "desc";
                            onSortChange(key, nextDir);
                          }}
                          className="inline-flex min-h-touch items-center gap-1.5 rounded-control px-1 text-left font-semibold uppercase tracking-wide text-ink-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          <span>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                          </span>
                          <span aria-hidden="true" className="text-xs">
                            {isSorted ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
                          </span>
                        </button>
                      ) : (
                        <div className="flex min-h-touch items-center">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-ink-secondary"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-ground/60">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle text-ink">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 text-sm text-ink-secondary">
          <p>
            {labels?.showingRange ? (
              labels.showingRange(startRow, endRow, pagination.total)
            ) : (
              <>
                Showing <span className="font-medium text-ink">{startRow}</span>–
                <span className="font-medium text-ink">{endRow}</span> of{" "}
                <span className="font-medium text-ink">{pagination.total}</span>
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              aria-label={labels?.previousAria ?? "Previous page"}
            >
              {labels?.previous ?? "Previous"}
            </Button>
            <span className="px-2 text-xs font-medium text-ink">
              {labels?.pageOf
                ? labels.pageOf(pagination.page, totalPages)
                : `Page ${pagination.page} of ${totalPages}`}
            </span>
            <Button
              variant="secondary"
              disabled={pagination.page >= totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              aria-label={labels?.nextAria ?? "Next page"}
            >
              {labels?.next ?? "Next"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
