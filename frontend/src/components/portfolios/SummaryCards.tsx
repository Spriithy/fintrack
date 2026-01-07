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
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {/* Total Value Card */}
      <div className="bg-surface border border-border rounded-xl p-4 hover:border-primary/50 transition-colors group">
        <div className="flex items-center gap-2 text-muted-foreground text-[10px] uppercase tracking-wider mb-2">
          <Wallet className="w-3.5 h-3.5" />
          Valeur totale
        </div>
        <p className="font-display text-2xl text-foreground tabular-nums group-hover:text-primary transition-colors">
          {formatCurrency(totalValue, currency)}
        </p>
        {/* Visual breakdown bar */}
        <div className="mt-3 h-1 bg-muted rounded-full overflow-hidden flex">
          <div
            className="bg-accent h-full transition-all"
            style={{ width: `${cashPercent}%` }}
          />
          <div
            className="bg-primary h-full transition-all"
            style={{ width: `${assetsPercent}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-accent rounded-full" />
            {cashPercent.toFixed(0)}%
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-primary rounded-full" />
            {assetsPercent.toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Cash Balance Card */}
      <div className="bg-surface border border-border rounded-xl p-4 hover:border-accent/50 transition-colors">
        <div className="flex items-center gap-2 text-muted-foreground text-[10px] uppercase tracking-wider mb-2">
          <PiggyBank className="w-3.5 h-3.5" />
          Liquidités
        </div>
        <p className="font-display text-2xl text-accent tabular-nums">
          {formatCurrency(cashBalance, currency)}
        </p>
        {/* Per-currency breakdown */}
        {summary.cash_balances && summary.cash_balances.length > 0 ? (
          <div className="mt-2 space-y-0.5">
            {summary.cash_balances.map((bal) => (
              <div key={bal.currency} className="flex justify-between text-xs text-muted-foreground">
                <span>{formatCurrency(Number(bal.amount), bal.currency)}</span>
                {bal.fx_rate && (
                  <span className="text-[10px]">@{Number(bal.fx_rate).toFixed(4)}</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">
            Disponible
          </p>
        )}
      </div>

      {/* Assets Value Card */}
      <div className="bg-surface border border-border rounded-xl p-4 hover:border-primary/50 transition-colors">
        <div className="flex items-center gap-2 text-muted-foreground text-[10px] uppercase tracking-wider mb-2">
          <TrendingUp className="w-3.5 h-3.5" />
          Actifs investis
        </div>
        <p className="font-display text-2xl text-primary tabular-nums">
          {formatCurrency(assetsValue, currency)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {summary.positions.length} position{summary.positions.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Dividends Card */}
      <div className="bg-surface border border-border rounded-xl p-4 hover:border-positive/50 transition-colors">
        <div className="flex items-center gap-2 text-muted-foreground text-[10px] uppercase tracking-wider mb-2">
          <Coins className="w-3.5 h-3.5" />
          Dividendes
        </div>
        <p className="font-display text-2xl text-positive tabular-nums">
          {formatCurrency(totalDividends, currency)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Cumulé
        </p>
      </div>
    </div>
  )
}
