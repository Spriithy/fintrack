import { useMemo } from 'react'
import { createColumnHelper } from '@tanstack/react-table'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { DataTable } from '@/components/tables'
import { formatCurrency } from '@/lib/utils'
import type { PositionSummary } from '@/types'

interface PositionsTableProps {
  positions: PositionSummary[]
  currency: string
}

const columnHelper = createColumnHelper<PositionSummary>()

export function PositionsTable({ positions, currency }: PositionsTableProps) {
  const columns = useMemo(
    () => [
      columnHelper.accessor('symbol', {
        header: 'Actif',
        size: 250,
        cell: (info) => {
          const position = info.row.original
          return (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary-muted flex items-center justify-center flex-shrink-0">
                <span className="text-primary font-semibold text-xs">
                  {position.symbol.slice(0, 2)}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">{position.symbol}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                    {position.asset_type}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground truncate max-w-[180px]">
                  {position.name}
                </div>
              </div>
            </div>
          )
        },
      }),
      columnHelper.accessor('quantity', {
        header: 'Quantité',
        cell: (info) => (
          <div className="text-right tabular-nums text-foreground">
            {Number(info.getValue()).toLocaleString('fr-FR', { maximumFractionDigits: 4 })}
          </div>
        ),
      }),
      columnHelper.accessor('average_cost', {
        header: 'Coût moyen',
        cell: (info) => (
          <div className="text-right tabular-nums text-muted-foreground">
            {formatCurrency(info.getValue(), currency)}
          </div>
        ),
      }),
      columnHelper.accessor('total_cost_basis', {
        header: 'Coût total',
        cell: (info) => (
          <div className="text-right tabular-nums font-medium text-foreground">
            {formatCurrency(info.getValue(), currency)}
          </div>
        ),
      }),
      columnHelper.accessor('total_dividends', {
        header: 'Dividendes',
        cell: (info) => {
          const value = Number(info.getValue())
          return (
            <div className={`text-right tabular-nums ${value > 0 ? 'text-positive' : 'text-muted-foreground'}`}>
              {formatCurrency(value, currency)}
            </div>
          )
        },
      }),
      columnHelper.accessor('realized_pnl', {
        header: '+/- Value',
        cell: (info) => {
          const value = Number(info.getValue())
          return (
            <div className="flex items-center justify-end gap-1.5">
              {value > 0 ? (
                <TrendingUp className="w-3.5 h-3.5 text-positive" />
              ) : value < 0 ? (
                <TrendingDown className="w-3.5 h-3.5 text-negative" />
              ) : (
                <Minus className="w-3.5 h-3.5 text-muted-foreground" />
              )}
              <span
                className={`tabular-nums font-medium ${
                  value > 0 ? 'text-positive' : value < 0 ? 'text-negative' : 'text-muted-foreground'
                }`}
              >
                {value >= 0 ? '+' : ''}
                {formatCurrency(value, currency)}
              </span>
            </div>
          )
        },
      }),
      columnHelper.accessor('yield_on_cost', {
        header: 'Rendement',
        cell: (info) => {
          const value = Number(info.getValue())
          return (
            <div className="text-right">
              <span
                className={`tabular-nums font-medium px-2 py-0.5 rounded text-xs ${
                  value > 0 ? 'text-positive bg-positive-muted' : 'text-muted-foreground bg-muted'
                }`}
              >
                {value.toFixed(2)}%
              </span>
            </div>
          )
        },
      }),
    ],
    [currency]
  )

  return (
    <DataTable
      data={positions}
      columns={columns}
      density="compact"
      emptyMessage="Aucune position ouverte"
      emptyIcon={<TrendingUp className="w-10 h-10" />}
    />
  )
}
