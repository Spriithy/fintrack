import { createColumnHelper } from '@tanstack/react-table'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { DataTable } from '@/components/ui/DataTable'
import { formatCurrencyCode } from '@/lib/utils'
import type { PositionSummary } from '@/types'

interface PositionsTableProps {
  positions: PositionSummary[]
  currency: string
}

const columnHelper = createColumnHelper<PositionSummary>()

/**
 * Format quantity with fixed 2 decimals, dimmed decimal part
 */
function formatQuantityAligned(value: number | string): { integer: string; decimal: string } {
  const num = typeof value === 'string' ? parseFloat(value) : value
  const formatted = num.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const parts = formatted.split(',')
  return {
    integer: parts[0],
    decimal: parts[1] || '00',
  }
}

export function PositionsTable({ positions, currency }: PositionsTableProps) {
  const columns = [
      columnHelper.accessor('symbol', {
        header: 'Actif',
        size: 300,
        cell: (info) => {
          const position = info.row.original
          return (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary-muted flex items-center justify-center flex-shrink-0">
                <span className="text-primary font-semibold text-xs">
                  {position.name.slice(0, 2).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-foreground text-sm">{position.name}</span>
                  <span className="text-[9px] px-1 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                    {position.asset_type}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {position.symbol}
                </div>
              </div>
            </div>
          )
        },
      }),
      columnHelper.accessor('quantity', {
        header: 'Quantité',
        size: 80,
        cell: (info) => {
          const { integer, decimal } = formatQuantityAligned(info.getValue())
          return (
            <div className="text-right tabular-nums text-foreground">
              {integer}
              <span className="text-muted-foreground">,{decimal}</span>
            </div>
          )
        },
      }),
      columnHelper.accessor('average_cost', {
        header: 'Coût moyen',
        size: 110,
        cell: (info) => {
          const position = info.row.original
          return (
            <div className="text-right tabular-nums text-muted-foreground">
              {formatCurrencyCode(info.getValue(), position.asset_currency)}
            </div>
          )
        },
      }),
      columnHelper.accessor('total_cost_basis', {
        header: 'Coût total',
        size: 110,
        cell: (info) => (
          <div className="text-right tabular-nums font-medium text-foreground">
            {formatCurrencyCode(info.getValue(), currency)}
          </div>
        ),
      }),
      columnHelper.accessor('total_dividends', {
        header: 'Dividendes',
        size: 120,
        cell: (info) => {
          const position = info.row.original
          const valueBase = Number(info.getValue()) || 0
          const valueNative = Number(position.total_dividends_native) || 0
          const isNonBaseCurrency = position.asset_currency !== currency

          if (valueBase === 0 && valueNative === 0) {
            return (
              <div className="text-right tabular-nums text-muted-foreground">
                {formatCurrencyCode(0, currency)}
              </div>
            )
          }

          return (
            <div className="text-right tabular-nums">
              {isNonBaseCurrency ? (
                <>
                  <div className="text-positive">
                    {formatCurrencyCode(valueNative, position.asset_currency)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatCurrencyCode(valueBase, currency)}
                  </div>
                </>
              ) : (
                <div className={valueBase > 0 ? 'text-positive' : 'text-muted-foreground'}>
                  {formatCurrencyCode(valueBase, currency)}
                </div>
              )}
            </div>
          )
        },
      }),
      columnHelper.accessor('realized_pnl', {
        header: '+/- Value',
        size: 130,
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
                {formatCurrencyCode(value, currency)}
              </span>
            </div>
          )
        },
      }),
      columnHelper.accessor('yield_on_cost', {
        header: 'Rendement',
        size: 100,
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
  ]

  return (
    <DataTable
      data={positions}
      columns={columns}
      density="tight"
      defaultSorting={[{ id: 'total_cost_basis', desc: true }]}
      emptyMessage="Aucune position ouverte"
      emptyIcon={<TrendingUp className="w-10 h-10" />}
    />
  )
}
