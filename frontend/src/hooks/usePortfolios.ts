import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { Portfolio, PortfolioCreate, PortfolioUpdate } from '@/types'

export function usePortfolios() {
  return useQuery({
    queryKey: ['portfolios'],
    queryFn: async () => {
      const { data } = await api.get<Portfolio[]>('/portfolios')
      return data
    },
  })
}

export function usePortfolio(id: number) {
  return useQuery({
    queryKey: ['portfolios', id],
    queryFn: async () => {
      const { data } = await api.get<Portfolio>(`/portfolios/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreatePortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (portfolio: PortfolioCreate) => {
      const { data } = await api.post<Portfolio>('/portfolios', portfolio)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portfolios'] })
    },
  })
}

export function useUpdatePortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...portfolio }: PortfolioUpdate & { id: number }) => {
      const { data } = await api.put<Portfolio>(`/portfolios/${id}`, portfolio)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portfolios'] })
    },
  })
}

export function useDeletePortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/portfolios/${id}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portfolios'] })
    },
  })
}
