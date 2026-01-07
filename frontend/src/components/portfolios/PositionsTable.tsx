import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { PositionSummary } from '@/types'

interface PositionsTableProps {
  positions: PositionSummary[]
  currency: string
}

export function PositionsTable({ positions, currency }: PositionsTableProps) {
  if (positions.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed border-border rounded-xl bg-surface/50">
        <TrendingUp className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-muted-foreground font-medium">Aucune position ouverte</p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Ajoutez des opérations d'achat pour voir vos positions
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px]">
        <thead>
          <tr className="text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
            <th className="text-left px-4 py-3">Actif</th>
            <th className="text-right px-4 py-3">Quantité</th>
            <th className="text-right px-4 py-3">Coût moyen</th>
            <th className="text-right px-4 py-3">Coût total</th>
            <th className="text-right px-4 py-3">Dividendes</th>
            <th className="text-right px-4 py-3">+/- Value réalisée</th>
            <th className="text-right px-4 py-3">Rendement</th>
          </tr>
        </thead>
        <tbody>
          {positions.map((position) => {
            const realizedPnl = Number(position.realized_pnl)
            const yieldOnCost = Number(position.yield_on_cost)
            const totalDividends = Number(position.total_dividends)

            return (
              <tr
                key={position.asset_id}
                className="border-b border-border-subtle hover:bg-muted/30 transition-colors"
              >
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-muted flex items-center justify-center">
                      <span className="text-primary font-semibold text-sm">
                        {position.symbol.slice(0, 2)}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-foreground">{position.symbol}</span>
                      <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {position.asset_type}
                      </span>
                      <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                        {position.name}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 text-right tabular-nums text-foreground">
                  {Number(position.quantity).toLocaleString('fr-FR', { maximumFractionDigits: 4 })}
                </td>
                <td className="px-4 py-4 text-right tabular-nums text-muted-foreground">
                  {formatCurrency(position.average_cost, currency)}
                </td>
                <td className="px-4 py-4 text-right tabular-nums font-medium text-foreground">
                  {formatCurrency(position.total_cost_basis, currency)}
                </td>
                <td className="px-4 py-4 text-right tabular-nums">
                  <span className={totalDividends > 0 ? 'text-positive' : 'text-muted-foreground'}>
                    {formatCurrency(totalDividends, currency)}
                  </span>
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {realizedPnl > 0 ? (
                      <TrendingUp className="w-4 h-4 text-positive" />
                    ) : realizedPnl < 0 ? (
                      <TrendingDown className="w-4 h-4 text-negative" />
                    ) : (
                      <Minus className="w-4 h-4 text-muted-foreground" />
                    )}
                    <span
                      className={`tabular-nums font-medium ${
                        realizedPnl > 0
                          ? 'text-positive'
                          : realizedPnl < 0
                            ? 'text-negative'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {realizedPnl >= 0 ? '+' : ''}
                      {formatCurrency(realizedPnl, currency)}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-4 text-right">
                  <span
                    className={`tabular-nums font-medium px-2 py-1 rounded ${
                      yieldOnCost > 0
                        ? 'text-positive bg-positive-muted'
                        : 'text-muted-foreground bg-muted'
                    }`}
                  >
                    {yieldOnCost.toFixed(2)}%
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
