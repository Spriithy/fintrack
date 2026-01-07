import { useMemo } from 'react'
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

export interface AggregatedData {
  totalNetWorth: number
  totalCash: number
  totalInvested: number
  totalDividends: number
  ytdDividends: number
  allocations: AllocationItem[]
  positions: PositionWithGain[]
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

  // Fetch YTD dividends for all portfolios
  const currentYear = new Date().getFullYear()
  const dividendQueries = useQueries({
    queries: (portfolios ?? []).map((portfolio) => ({
      queryKey: ['portfolios', portfolio.id, 'dividends', currentYear],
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

  // Aggregate data
  const aggregatedData = useMemo(() => {
    let totalNetWorth = 0
    let totalCash = 0
    let totalInvested = 0
    let totalDividends = 0
    let ytdDividends = 0

    const positionsMap = new Map<string, PositionWithGain>()
    const portfolioSummaries: AggregatedData['portfolioSummaries'] = []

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

        // Aggregate positions by symbol
        summary.positions.forEach((position) => {
          const existing = positionsMap.get(position.symbol)
          const positionValue = Number(position.total_cost_basis) || 0
          const positionCostBasis = Number(position.total_cost_basis) || 0
          const positionGain = Number(position.realized_pnl) || 0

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

      // Add YTD dividends
      if (dividendQuery?.data) {
        ytdDividends += Number(dividendQuery.data.total_year) || 0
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

    return {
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
    }
  }, [portfolios, summaryQueries, dividendQueries, isLoading, isError])

  return aggregatedData
}
