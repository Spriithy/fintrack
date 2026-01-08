import { PageHeader } from '@/components/layout'
import { useDashboard } from '@/hooks/useDashboard'
import { AggregatedMetrics } from './AggregatedMetrics'
import { PortfolioSummaryTable } from './PortfolioSummaryTable'
import { AssetTypeChart } from '@/components/charts/AssetTypeChart'
import { PortfolioWeightsChart } from '@/components/charts/PortfolioWeightsChart'
import { DividendOverviewChart } from '@/components/charts/DividendOverviewChart'
import { LayoutDashboard } from 'lucide-react'

interface DashboardPageProps {
  onSelectPortfolio: (portfolioId: number) => void
}

export function DashboardPage({ onSelectPortfolio }: DashboardPageProps) {
  const {
    totalNetWorth,
    totalCash,
    totalInvested,
    totalDividends,
    ytdDividends,
    assetTypeAllocations,
    portfolioWeights,
    monthlyDividends,
    portfolioSummaries,
    isLoading,
    isError,
  } = useDashboard()

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 animate-fade-in">
        <div className="w-12 h-12 rounded-xl bg-negative-muted flex items-center justify-center">
          <LayoutDashboard className="w-6 h-6 text-negative" />
        </div>
        <p className="text-negative">Erreur lors du chargement du tableau de bord</p>
      </div>
    )
  }

  const currentDate = new Date().toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Tableau de bord"
        subtitle={`Vue d'ensemble de votre patrimoine au ${currentDate}`}
      />

      {/* Aggregated Metrics */}
      <AggregatedMetrics
        totalNetWorth={totalNetWorth}
        totalCash={totalCash}
        totalInvested={totalInvested}
        totalDividends={totalDividends}
        ytdDividends={ytdDividends}
        isLoading={isLoading}
      />

      {/* Portfolio Weights & Asset Types Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PortfolioWeightsChart
          weights={portfolioWeights}
          totalValue={totalNetWorth}
          isLoading={isLoading}
        />
        <AssetTypeChart
          allocations={assetTypeAllocations}
          totalValue={totalInvested}
          isLoading={isLoading}
        />
      </div>

      {/* Dividends Overview (full width) */}
      <DividendOverviewChart
        monthlyDividends={monthlyDividends}
        ytdDividends={ytdDividends}
        totalDividends={totalDividends}
        isLoading={isLoading}
      />

      {/* Portfolio Summary Table */}
      <PortfolioSummaryTable
        portfolioSummaries={portfolioSummaries}
        onSelectPortfolio={onSelectPortfolio}
      />
    </div>
  )
}
