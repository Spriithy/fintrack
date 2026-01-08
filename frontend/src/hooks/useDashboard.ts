import { useQueries } from '@tanstack/react-query'
import api from '@/lib/api'
import { usePortfolios } from './usePortfolios'
import type { PortfolioSummary, DividendSummaryResponse, Portfolio } from '@/types'

export interface AllocationItem {
  name: string
  symbol: string
  value: number
  percent: number
  type: 'cash' | 'asset'
  assetType?: string
}

export interface PositionWithGain {
  symbol: string
  name: string
  assetType: string
  value: number
  costBasis: number
  gain: number
  gainPercent: number
  portfolioId: number
  portfolioName: string
}

export interface AssetTypeAllocation {
  assetType: string
  label: string
  value: number
  percent: number
  count: number
}

export interface PortfolioWeight {
  portfolioId: number
  name: string
  broker: string
  accountType: string
  value: number
  percent: number
  investedValue: number
  cashValue: number
  dividends: number
}

export interface MonthlyDividendByPortfolio {
  month: string
  total: number
  byPortfolio: Record<string, number>
}

export interface AggregatedData {
  totalNetWorth: number
  totalCash: number
  totalInvested: number
  totalDividends: number
  ytdDividends: number
  allocations: AllocationItem[]
  positions: PositionWithGain[]
  assetTypeAllocations: AssetTypeAllocation[]
  portfolioWeights: PortfolioWeight[]
  monthlyDividends: MonthlyDividendByPortfolio[]
  portfolioSummaries: Array<{
    portfolio: Portfolio
    summary: PortfolioSummary | null
    isLoading: boolean
  }>
  isLoading: boolean
  isError: boolean
}

export function useDashboard(): AggregatedData {
  const { data: portfolios, isLoading: portfoliosLoading, isError: portfoliosError } = usePortfolios()

  // Fetch summaries for all portfolios in parallel
  const summaryQueries = useQueries({
    queries: (portfolios ?? []).map((portfolio) => ({
      queryKey: ['portfolios', portfolio.id, 'summary'],
      queryFn: async () => {
        const { data } = await api.get<PortfolioSummary>(`/portfolios/${portfolio.id}/summary`)
        return data
      },
      enabled: !!portfolio.id,
      staleTime: 30000, // 30 seconds
    })),
  })

  // Fetch dividends for all portfolios (last 12 months for chart)
  const currentYear = new Date().getFullYear()
  const dividendQueries = useQueries({
    queries: (portfolios ?? []).map((portfolio) => ({
      queryKey: ['portfolios', portfolio.id, 'dividends', 'last_12_months'],
      queryFn: async () => {
        const { data } = await api.get<DividendSummaryResponse>(
          `/portfolios/${portfolio.id}/dividends/monthly?period=last_12_months`
        )
        return data
      },
      enabled: !!portfolio.id,
      staleTime: 60000, // 1 minute
    })),
  })

  // Fetch YTD dividends separately
  const ytdDividendQueries = useQueries({
    queries: (portfolios ?? []).map((portfolio) => ({
      queryKey: ['portfolios', portfolio.id, 'dividends', 'ytd', currentYear],
      queryFn: async () => {
        const { data } = await api.get<DividendSummaryResponse>(
          `/portfolios/${portfolio.id}/dividends/monthly?year=${currentYear}`
        )
        return data
      },
      enabled: !!portfolio.id,
      staleTime: 60000, // 1 minute
    })),
  })

  const isLoading = portfoliosLoading || summaryQueries.some((q) => q.isLoading)
  const isError = portfoliosError || summaryQueries.some((q) => q.isError)

  // Asset type labels for display
  const ASSET_TYPE_LABELS: Record<string, string> = {
    ETF: 'ETF',
    STOCK: 'Actions',
    BOND: 'Obligations',
    FUND: 'Fonds',
    OPTION: 'Options',
    CRYPTO: 'Crypto',
    OTHER: 'Autres',
  }

  // Aggregate data (React Compiler handles memoization)
  const computeAggregatedData = (): AggregatedData => {
    let totalNetWorth = 0
    let totalCash = 0
    let totalInvested = 0
    let totalDividends = 0
    let ytdDividends = 0

    const positionsMap = new Map<string, PositionWithGain>()
    const portfolioSummaries: AggregatedData['portfolioSummaries'] = []
    const assetTypeMap = new Map<string, { value: number; count: number }>()
    const portfolioWeights: PortfolioWeight[] = []
    const monthlyDividendsMap = new Map<string, { total: number; byPortfolio: Record<string, number> }>()

    portfolios?.forEach((portfolio, index) => {
      const summaryQuery = summaryQueries[index]
      const dividendQuery = dividendQueries[index]
      const summary = summaryQuery?.data

      portfolioSummaries.push({
        portfolio,
        summary: summary ?? null,
        isLoading: summaryQuery?.isLoading ?? false,
      })

      if (summary) {
        const portfolioCash = Number(summary.cash_balance) || 0
        const portfolioValue = Number(summary.total_value) || 0
        const portfolioCostBasis = Number(summary.total_cost_basis) || 0
        const portfolioDividends = Number(summary.total_dividends) || 0

        totalCash += portfolioCash
        totalNetWorth += portfolioValue
        totalInvested += portfolioCostBasis
        totalDividends += portfolioDividends

        // Track portfolio weight
        portfolioWeights.push({
          portfolioId: portfolio.id,
          name: portfolio.name,
          broker: portfolio.broker,
          accountType: portfolio.account_type,
          value: portfolioValue,
          percent: 0, // Will calculate after
          investedValue: portfolioCostBasis,
          cashValue: portfolioCash,
          dividends: portfolioDividends,
        })

        // Aggregate positions by symbol and asset type
        summary.positions.forEach((position) => {
          const existing = positionsMap.get(position.symbol)
          const positionValue = Number(position.total_cost_basis) || 0
          const positionCostBasis = Number(position.total_cost_basis) || 0
          const positionGain = Number(position.realized_pnl) || 0
          const assetType = position.asset_type || 'OTHER'

          // Track asset type allocation
          const existingAssetType = assetTypeMap.get(assetType)
          if (existingAssetType) {
            existingAssetType.value += positionValue
            existingAssetType.count += 1
          } else {
            assetTypeMap.set(assetType, { value: positionValue, count: 1 })
          }

          if (existing) {
            existing.value += positionValue
            existing.costBasis += positionCostBasis
            existing.gain += positionGain
          } else {
            positionsMap.set(position.symbol, {
              symbol: position.symbol,
              name: position.name,
              assetType: position.asset_type,
              value: positionValue,
              costBasis: positionCostBasis,
              gain: positionGain,
              gainPercent: 0, // Will calculate after
              portfolioId: portfolio.id,
              portfolioName: portfolio.name,
            })
          }
        })
      }

      // Add YTD dividends from ytdDividendQueries
      const ytdQuery = ytdDividendQueries[index]
      if (ytdQuery?.data) {
        ytdDividends += Number(ytdQuery.data.total_period) || 0
      }

      // Aggregate monthly dividends by portfolio (from last 12 months query)
      if (dividendQuery?.data) {
        dividendQuery.data.months.forEach((monthData) => {
          const existing = monthlyDividendsMap.get(monthData.month)
          const monthTotal = Number(monthData.total) || 0

          if (monthTotal > 0) {
            if (existing) {
              existing.total += monthTotal
              existing.byPortfolio[portfolio.name] = monthTotal
            } else {
              monthlyDividendsMap.set(monthData.month, {
                total: monthTotal,
                byPortfolio: { [portfolio.name]: monthTotal },
              })
            }
          }
        })
      }
    })

    // Calculate gain percentages and build positions array
    const positions: PositionWithGain[] = Array.from(positionsMap.values()).map((pos) => ({
      ...pos,
      gainPercent: pos.costBasis > 0 ? (pos.gain / pos.costBasis) * 100 : 0,
    }))

    // Sort positions by absolute value (largest first)
    positions.sort((a, b) => Math.abs(b.value) - Math.abs(a.value))

    // Build allocations
    const allocations: AllocationItem[] = []

    // Add cash as first allocation
    if (totalCash > 0) {
      allocations.push({
        name: 'Liquidités',
        symbol: 'CASH',
        value: totalCash,
        percent: totalNetWorth > 0 ? (totalCash / totalNetWorth) * 100 : 0,
        type: 'cash',
      })
    }

    // Add asset positions
    positions.forEach((pos) => {
      allocations.push({
        name: pos.name,
        symbol: pos.symbol,
        value: pos.value,
        percent: totalNetWorth > 0 ? (pos.value / totalNetWorth) * 100 : 0,
        type: 'asset',
        assetType: pos.assetType,
      })
    })

    // Calculate portfolio weights with percentages
    portfolioWeights.forEach((pw) => {
      pw.percent = totalNetWorth > 0 ? (pw.value / totalNetWorth) * 100 : 0
    })
    portfolioWeights.sort((a, b) => b.value - a.value)

    // Build asset type allocations
    const totalAssetValue = totalNetWorth - totalCash
    const assetTypeAllocations: AssetTypeAllocation[] = Array.from(assetTypeMap.entries())
      .map(([assetType, data]) => ({
        assetType,
        label: ASSET_TYPE_LABELS[assetType] || assetType,
        value: data.value,
        percent: totalAssetValue > 0 ? (data.value / totalAssetValue) * 100 : 0,
        count: data.count,
      }))
      .sort((a, b) => b.value - a.value)

    // Build monthly dividends array sorted by month
    const monthlyDividends: MonthlyDividendByPortfolio[] = Array.from(monthlyDividendsMap.entries())
      .map(([month, data]) => ({
        month,
        total: data.total,
        byPortfolio: data.byPortfolio,
      }))
      .sort((a, b) => a.month.localeCompare(b.month))

    return {
      totalNetWorth,
      totalCash,
      totalInvested,
      totalDividends,
      ytdDividends,
      allocations,
      positions,
      assetTypeAllocations,
      portfolioWeights,
      monthlyDividends,
      portfolioSummaries,
      isLoading,
      isError,
    }
  }

  return computeAggregatedData()
}
