'use client'

import { useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  type PaginationState,
} from '@tanstack/react-table'
import { Button } from 'react-aria-components'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'

export type { ColumnFiltersState }

export type TableDensity = 'compact' | 'normal' | 'tight'

interface DataTableProps<TData> {
  data: TData[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<TData, any>[]
  density?: TableDensity
  sortable?: boolean
  columnFilters?: ColumnFiltersState
  pageSize?: number
  onRowClick?: (row: TData) => void
  emptyMessage?: string
  emptyIcon?: React.ReactNode
  defaultSorting?: SortingState
}

const densityStyles = {
  compact: {
    cell: 'px-3 py-2 text-[13px]',
    header: 'px-3 py-2.5',
  },
  normal: {
    cell: 'px-4 py-3 text-sm',
    header: 'px-4 py-3',
  },
  tight: {
    cell: 'px-2 py-1.5 text-sm',
    header: 'px-2 py-1.5',
  },
}

export function DataTable<TData>({
  data,
  columns,
  density = 'compact',
  sortable = true,
  columnFilters = [],
  pageSize = 50,
  onRowClick,
  emptyMessage = 'Aucune donnée',
  emptyIcon,
  defaultSorting = [],
}: DataTableProps<TData>) {
  'use no memo' // TanStack Table not yet compatible with React Compiler

  const [sorting, setSorting] = useState<SortingState>(defaultSorting)
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: sortable ? getSortedRowModel() : undefined,
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    autoResetAll: false,
  })

  const styles = densityStyles[density]

  if (data.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-xl">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          {emptyIcon && <div className="mb-3 text-muted-foreground/30">{emptyIcon}</div>}
          <p className="text-muted-foreground font-medium">{emptyMessage}</p>
        </div>
      </div>
    )
  }

  const pageCount = table.getPageCount()
  const currentPage = table.getState().pagination.pageIndex
  const totalRows = table.getFilteredRowModel().rows.length

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="table-header">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort() && sortable
                  const isSorted = header.column.getIsSorted()
                  const ariaSort = isSorted === 'asc' ? 'ascending' : isSorted === 'desc' ? 'descending' : undefined

                  const handleKeyDown = (e: React.KeyboardEvent) => {
                    if (canSort && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault()
                      header.column.toggleSorting()
                    }
                  }

                  return (
                    <th
                      key={header.id}
                      className={`${styles.header} text-left font-semibold text-[11px] uppercase tracking-wider ${
                        canSort ? 'cursor-pointer select-none hover:text-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary/50' : ''
                      }`}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      onKeyDown={canSort ? handleKeyDown : undefined}
                      tabIndex={canSort ? 0 : undefined}
                      role={canSort ? 'button' : undefined}
                      aria-sort={canSort ? ariaSort : undefined}
                      style={{ width: header.column.getSize() !== 150 ? header.column.getSize() : undefined }}
                    >
                      <div className="flex items-center gap-1.5">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && (
                          <span className="text-muted-foreground" aria-hidden="true">
                            {isSorted === 'asc' ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : isSorted === 'desc' ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronsUpDown className="w-3.5 h-3.5 opacity-50" />
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`table-row ${onRowClick ? 'cursor-pointer' : ''}`}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={styles.cell}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-sm text-muted-foreground">
            {totalRows} résultat{totalRows > 1 ? 's' : ''}
          </span>
          <div className="flex items-center gap-1">
            <Button
              onPress={() => table.setPageIndex(0)}
              isDisabled={!table.getCanPreviousPage()}
              className="p-1.5 rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsLeft className="w-4 h-4" />
            </Button>
            <Button
              onPress={() => table.previousPage()}
              isDisabled={!table.getCanPreviousPage()}
              className="p-1.5 rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="px-3 text-sm tabular-nums">
              {currentPage + 1} / {pageCount}
            </span>
            <Button
              onPress={() => table.nextPage()}
              isDisabled={!table.getCanNextPage()}
              className="p-1.5 rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              onPress={() => table.setPageIndex(pageCount - 1)}
              isDisabled={!table.getCanNextPage()}
              className="p-1.5 rounded hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronsRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
