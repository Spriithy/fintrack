import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import type {
  PortfolioSummary,
  DividendSummaryResponse,
  CostsSummaryResponse,
  DividendPeriod,
  DividendSmoothing,
  CostsPeriod,
} from '@/types'

export function usePortfolioSummary(portfolioId: number) {
  return useQuery({
    queryKey: ['portfolios', portfolioId, 'summary'],
    queryFn: async () => {
      const { data } = await api.get<PortfolioSummary>(
        `/portfolios/${portfolioId}/summary`
      )
      return data
    },
    enabled: !!portfolioId,
  })
}

export interface DividendOptions {
  period: DividendPeriod
  smoothing: DividendSmoothing
}

export function useMonthlyDividends(portfolioId: number, options: DividendOptions) {
  const { period, smoothing } = options
  return useQuery({
    queryKey: ['portfolios', portfolioId, 'dividends', period, smoothing],
    queryFn: async () => {
      const params = new URLSearchParams({
        period,
        smoothing,
      })
      const { data } = await api.get<DividendSummaryResponse>(
        `/portfolios/${portfolioId}/dividends/monthly?${params}`
      )
      return data
    },
    enabled: !!portfolioId,
    placeholderData: (previousData) => previousData,
  })
}

export function usePortfolioCosts(portfolioId: number, period: CostsPeriod) {
  return useQuery({
    queryKey: ['portfolios', portfolioId, 'costs', period],
    queryFn: async () => {
      const params = new URLSearchParams({ period })
      const { data } = await api.get<CostsSummaryResponse>(
        `/portfolios/${portfolioId}/costs?${params}`
      )
      return data
    },
    enabled: !!portfolioId,
    placeholderData: (previousData) => previousData,
  })
}
