import { PageHeader } from '@/components/layout'
import { useDashboard } from '@/hooks/useDashboard'
import { AggregatedMetrics } from './AggregatedMetrics'
import { PortfolioSummaryTable } from './PortfolioSummaryTable'
import { AllocationChart } from '@/components/charts/AllocationChart'
import { GainsTreemap } from '@/components/charts/GainsTreemap'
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
    allocations,
    positions,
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

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AllocationChart
          allocations={allocations}
          totalValue={totalNetWorth}
          isLoading={isLoading}
        />
        <GainsTreemap
          positions={positions}
          isLoading={isLoading}
        />
      </div>

      {/* Portfolio Summary Table */}
      <PortfolioSummaryTable
        portfolioSummaries={portfolioSummaries}
        onSelectPortfolio={onSelectPortfolio}
      />
    </div>
  )
}
