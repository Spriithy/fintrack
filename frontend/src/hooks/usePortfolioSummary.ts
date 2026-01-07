import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import type { PortfolioSummary, DividendSummaryResponse } from '@/types'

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

export function useMonthlyDividends(portfolioId: number, year?: number) {
  return useQuery({
    queryKey: ['portfolios', portfolioId, 'dividends', year],
    queryFn: async () => {
      const params = year ? `?year=${year}` : ''
      const { data } = await api.get<DividendSummaryResponse>(
        `/portfolios/${portfolioId}/dividends/monthly${params}`
      )
      return data
    },
    enabled: !!portfolioId,
  })
}
