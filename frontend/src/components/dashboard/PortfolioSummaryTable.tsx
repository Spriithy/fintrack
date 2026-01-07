import { ChevronRight, Briefcase } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { Portfolio, PortfolioSummary } from '@/types'

interface PortfolioSummaryTableProps {
  portfolioSummaries: Array<{
    portfolio: Portfolio
    summary: PortfolioSummary | null
    isLoading: boolean
  }>
  onSelectPortfolio: (portfolioId: number) => void
}

const ACCOUNT_TYPE_COLORS: Record<string, string> = {
  'PEA': 'bg-positive/20 text-positive',
  'PEA_PME': 'bg-accent/20 text-accent',
  'CTO': 'bg-muted text-muted-foreground',
  'AV': 'bg-primary/20 text-primary',
  'Livret A': 'bg-accent/20 text-accent',
  'PEE': 'bg-positive/20 text-positive',
  'PER': 'bg-primary/20 text-primary',
}

export function PortfolioSummaryTable({ portfolioSummaries, onSelectPortfolio }: PortfolioSummaryTableProps) {
  if (portfolioSummaries.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-xl p-8 text-center">
        <Briefcase className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
        <p className="text-muted-foreground font-medium">Aucun portefeuille</p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Créez votre premier portefeuille pour commencer
        </p>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h3 className="font-display text-lg text-foreground">Portefeuilles</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="text-left px-4 py-3">Portefeuille</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-right px-4 py-3">Valeur totale</th>
              <th className="text-right px-4 py-3">Liquidités</th>
              <th className="text-right px-4 py-3">Positions</th>
              <th className="text-right px-4 py-3">Dividendes</th>
              <th className="w-10 px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {portfolioSummaries.map(({ portfolio, summary, isLoading }) => {
              const typeColorClass = ACCOUNT_TYPE_COLORS[portfolio.account_type] || 'bg-muted text-muted-foreground'

              return (
                <tr
                  key={portfolio.id}
                  className="table-row cursor-pointer group"
                  onClick={() => onSelectPortfolio(portfolio.id)}
                >
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-foreground group-hover:text-primary transition-colors">
                        {portfolio.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{portfolio.broker}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${typeColorClass}`}>
                      {portfolio.account_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {isLoading ? (
                      <div className="h-4 w-20 bg-muted rounded animate-shimmer ml-auto" />
                    ) : (
                      <span className="font-medium text-foreground">
                        {formatCurrency(Number(summary?.total_value ?? 0), portfolio.currency)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                    {isLoading ? (
                      <div className="h-4 w-16 bg-muted rounded animate-shimmer ml-auto" />
                    ) : (
                      formatCurrency(Number(summary?.cash_balance ?? 0), portfolio.currency)
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                    {isLoading ? (
                      <div className="h-4 w-8 bg-muted rounded animate-shimmer ml-auto" />
                    ) : (
                      summary?.positions.length ?? 0
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {isLoading ? (
                      <div className="h-4 w-16 bg-muted rounded animate-shimmer ml-auto" />
                    ) : (
                      <span className="text-positive">
                        {formatCurrency(Number(summary?.total_dividends ?? 0), portfolio.currency)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
