import { useState } from 'react'
import { Briefcase } from 'lucide-react'
import { usePortfolioSummary, useMonthlyDividends, usePortfolioCosts, type DividendOptions } from '@/hooks/usePortfolioSummary'
import { SummaryCards } from './SummaryCards'
import { PositionsTable } from './PositionsTable'
import { DividendChart } from '@/components/charts/DividendChart'
import { CostsChart } from '@/components/charts/CostsChart'
import type { CostsPeriod } from '@/types'

interface PortfolioOverviewProps {
  portfolioId: number
  currency: string
  hideSummaryCards?: boolean
}

export function PortfolioOverview({ portfolioId, currency, hideSummaryCards = false }: PortfolioOverviewProps) {
  const [dividendOptions, setDividendOptions] = useState<DividendOptions>({
    period: 'last_12_months',
    smoothing: 'none',
  })
  const [costsPeriod, setCostsPeriod] = useState<CostsPeriod>('all_time')
  const { data: summary, isLoading: summaryLoading, error: summaryError } = usePortfolioSummary(portfolioId)
  const { data: dividends, isLoading: dividendsLoading } = useMonthlyDividends(portfolioId, dividendOptions)
  const { data: costs, isLoading: costsLoading } = usePortfolioCosts(portfolioId, costsPeriod)

  if (summaryLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Loading skeleton for cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-surface border border-border rounded-xl p-5 h-32">
              <div className="h-3 w-20 bg-muted rounded mb-4" />
              <div className="h-8 w-32 bg-muted rounded" />
            </div>
          ))}
        </div>
        {/* Loading skeleton for table */}
        <div className="bg-surface border border-border rounded-xl p-6 h-64">
          <div className="h-4 w-40 bg-muted rounded mb-4" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-muted rounded" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (summaryError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="w-12 h-12 rounded-xl bg-negative-muted flex items-center justify-center">
          <Briefcase className="w-6 h-6 text-negative" />
        </div>
        <p className="text-negative">Erreur lors du chargement du récapitulatif</p>
      </div>
    )
  }

  if (!summary) {
    return null
  }

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      {!hideSummaryCards && <SummaryCards summary={summary} />}

      {/* Positions Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl text-foreground">Positions ouvertes</h3>
          <span className="text-sm text-muted-foreground">
            {summary.positions.length} position{summary.positions.length !== 1 ? 's' : ''}
          </span>
        </div>
        <PositionsTable positions={summary.positions} currency={currency} />
      </div>

      {/* Dividend Chart & Costs Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-display text-xl text-foreground">Dividendes</h3>
          {dividends && (
            <DividendChart
              data={dividends}
              currency={currency}
              options={dividendOptions}
              onOptionsChange={setDividendOptions}
            />
          )}
        </div>
        <div className="lg:col-span-1 space-y-4">
          <h3 className="font-display text-xl text-foreground">Coûts</h3>
          <CostsChart
            data={costs}
            isLoading={costsLoading}
            period={costsPeriod}
            onPeriodChange={setCostsPeriod}
          />
        </div>
      </div>
    </div>
  )
}
