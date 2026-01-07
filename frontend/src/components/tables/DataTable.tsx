import { useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'

export type TableDensity = 'compact' | 'normal'

interface DataTableProps<TData> {
  data: TData[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<TData, any>[]
  density?: TableDensity
  sortable?: boolean
  onRowClick?: (row: TData) => void
  emptyMessage?: string
  emptyIcon?: React.ReactNode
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
}

export function DataTable<TData>({
  data,
  columns,
  density = 'compact',
  sortable = true,
  onRowClick,
  emptyMessage = 'Aucune donnée',
  emptyIcon,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([])

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: sortable ? getSortedRowModel() : undefined,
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

                  return (
                    <th
                      key={header.id}
                      className={`${styles.header} text-left font-semibold text-[11px] uppercase tracking-wider ${
                        canSort ? 'cursor-pointer select-none hover:text-foreground transition-colors' : ''
                      }`}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      style={{ width: header.column.getSize() !== 150 ? header.column.getSize() : undefined }}
                    >
                      <div className="flex items-center gap-1.5">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && (
                          <span className="text-muted-foreground">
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
    </div>
  )
}
