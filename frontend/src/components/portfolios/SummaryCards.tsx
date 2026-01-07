import { Wallet, PiggyBank, TrendingUp, Coins } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { PortfolioSummary } from '@/types'

interface SummaryCardsProps {
  summary: PortfolioSummary
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const totalValue = Number(summary.total_value)
  const cashBalance = Number(summary.cash_balance)
  const assetsValue = Number(summary.total_cost_basis)
  const totalDividends = Number(summary.total_dividends)
  const currency = summary.currency

  // Calculate percentages for visual breakdown
  const cashPercent = totalValue > 0 ? (cashBalance / totalValue) * 100 : 0
  const assetsPercent = totalValue > 0 ? (assetsValue / totalValue) * 100 : 0

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* Total Value Card */}
      <div className="bg-surface border border-border rounded-xl p-5 hover:border-primary/50 transition-colors group">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-3">
          <Wallet className="w-4 h-4" />
          Valeur totale
        </div>
        <p className="font-display text-3xl text-foreground tabular-nums group-hover:text-primary transition-colors">
          {formatCurrency(totalValue, currency)}
        </p>
        {/* Visual breakdown bar */}
        <div className="mt-4 h-1.5 bg-muted rounded-full overflow-hidden flex">
          <div
            className="bg-accent h-full transition-all"
            style={{ width: `${cashPercent}%` }}
          />
          <div
            className="bg-primary h-full transition-all"
            style={{ width: `${assetsPercent}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-accent rounded-full" />
            Liquidités {cashPercent.toFixed(0)}%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-primary rounded-full" />
            Actifs {assetsPercent.toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Cash Balance Card */}
      <div className="bg-surface border border-border rounded-xl p-5 hover:border-accent/50 transition-colors">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-3">
          <PiggyBank className="w-4 h-4" />
          Liquidités
        </div>
        <p className="font-display text-3xl text-accent tabular-nums">
          {formatCurrency(cashBalance, currency)}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Disponible pour investir
        </p>
      </div>

      {/* Assets Value Card */}
      <div className="bg-surface border border-border rounded-xl p-5 hover:border-primary/50 transition-colors">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-3">
          <TrendingUp className="w-4 h-4" />
          Actifs investis
        </div>
        <p className="font-display text-3xl text-primary tabular-nums">
          {formatCurrency(assetsValue, currency)}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          {summary.positions.length} position{summary.positions.length !== 1 ? 's' : ''} ouverte{summary.positions.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Dividends Card */}
      <div className="bg-surface border border-border rounded-xl p-5 hover:border-positive/50 transition-colors">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-3">
          <Coins className="w-4 h-4" />
          Dividendes perçus
        </div>
        <p className="font-display text-3xl text-positive tabular-nums">
          {formatCurrency(totalDividends, currency)}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Cumulé toutes positions
        </p>
      </div>
    </div>
  )
}
