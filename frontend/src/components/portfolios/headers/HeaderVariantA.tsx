import { Button } from 'react-aria-components'
import { Link } from '@tanstack/react-router'
import { Pencil, Trash2, FileSpreadsheet, Upload, TrendingUp, TrendingDown, Minus, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { PORTFOLIO_TYPES, type Portfolio, type PortfolioSummary } from '@/types'
import { formatCurrency } from '@/lib/utils'

interface HeaderVariantAProps {
  portfolio: Portfolio
  summary: PortfolioSummary | undefined
  onEdit: () => void
  onDelete: () => void
  onBulkEntry: () => void
}

/**
 * Variant A: Financial Terminal Style
 * Dense horizontal layout with key metrics as the hero.
 * Inspired by Bloomberg/trading terminals.
 */
export function HeaderVariantA({ portfolio, summary, onEdit, onDelete, onBulkEntry }: HeaderVariantAProps) {
  const accountTypeLabel = PORTFOLIO_TYPES.find(t => t.value === portfolio.account_type)?.label ?? portfolio.account_type

  const totalValue = summary ? Number(summary.total_value) : 0
  const cashBalance = summary ? Number(summary.cash_balance) : 0
  const totalCostBasis = summary ? Number(summary.total_cost_basis) : 0
  const totalDividends = summary ? Number(summary.total_dividends) : 0
  const totalRealizedPnl = summary ? Number(summary.total_realized_pnl) : 0
  const currency = summary?.currency ?? portfolio.currency

  // Calculate unrealized P&L (simplified - would need market prices for accurate calc)
  const cashPercent = totalValue > 0 ? (cashBalance / totalValue) * 100 : 0
  const investedPercent = totalValue > 0 ? (totalCostBasis / totalValue) * 100 : 0

  // Yield calculations
  const yieldOnCost = totalCostBasis > 0 ? (totalDividends / totalCostBasis) * 100 : 0

  function getTrendIcon(value: number) {
    if (value > 0) return <TrendingUp className="w-3.5 h-3.5 text-positive" />
    if (value < 0) return <TrendingDown className="w-3.5 h-3.5 text-negative" />
    return <Minus className="w-3.5 h-3.5 text-muted-foreground" />
  }

  function getChangeArrow(value: number) {
    if (value > 0) return <ArrowUpRight className="w-4 h-4" />
    if (value < 0) return <ArrowDownRight className="w-4 h-4" />
    return null
  }

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      {/* Top bar with name and actions */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-muted/30">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-xl text-foreground">{portfolio.name}</h1>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-primary-muted text-primary rounded">
                {accountTypeLabel}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-muted text-muted-foreground rounded">
                {portfolio.broker}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/import"
            search={{ portfolioId: portfolio.id }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors active:scale-[0.98]"
          >
            <Upload className="w-3.5 h-3.5" />
            Import fichier
          </Link>
          <Button
            onPress={onBulkEntry}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-lg hover:bg-accent/80 transition-colors pressed:scale-[0.98]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Saisie
          </Button>
          <Button
            onPress={onEdit}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors pressed:scale-[0.98]"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button
            onPress={onDelete}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-negative bg-negative-muted rounded-lg hover:bg-negative/20 transition-colors pressed:scale-[0.98]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Main metrics bar */}
      <div className="p-5">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-6">
          {/* Total Value - Hero metric */}
          <div className="col-span-2 lg:col-span-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              Valeur totale
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-4xl tabular-nums text-foreground">
                {formatCurrency(totalValue, currency)}
              </span>
            </div>
            {/* Asset allocation bar */}
            <div className="mt-3 flex items-center gap-3">
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden flex">
                <div
                  className="bg-primary h-full transition-all"
                  style={{ width: `${investedPercent}%` }}
                />
                <div
                  className="bg-accent h-full transition-all"
                  style={{ width: `${cashPercent}%` }}
                />
              </div>
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-primary rounded-sm" />
                  Investi {investedPercent.toFixed(0)}%
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-accent rounded-sm" />
                  Cash {cashPercent.toFixed(0)}%
                </span>
              </div>
            </div>
          </div>

          {/* Cash */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              Liquidités
            </div>
            <div className="font-display text-2xl tabular-nums text-accent">
              {formatCurrency(cashBalance, currency)}
            </div>
            {summary?.cash_balances && summary.cash_balances.length > 1 && (
              <div className="text-xs text-muted-foreground mt-1">
                {summary.cash_balances.length} devises
              </div>
            )}
          </div>

          {/* Dividends */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              Dividendes
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-2xl tabular-nums text-positive">
                {formatCurrency(totalDividends, currency)}
              </span>
              {getTrendIcon(totalDividends)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {yieldOnCost.toFixed(2)}% de rendement
            </div>
          </div>

          {/* Realized P&L */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
              P&L Réalisé
            </div>
            <div className={`flex items-center gap-1 font-display text-2xl tabular-nums ${totalRealizedPnl >= 0 ? 'text-positive' : 'text-negative'}`}>
              {getChangeArrow(totalRealizedPnl)}
              {formatCurrency(Math.abs(totalRealizedPnl), currency)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Total cumulé
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
