import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { Transaction, TransactionCreate, TransactionUpdate } from '@/types'

interface TransactionFilters {
  portfolio_id?: number
  type?: string
  asset_id?: number
  from?: string
  to?: string
}

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.portfolio_id) params.set('portfolio_id', String(filters.portfolio_id))
      if (filters.type) params.set('type', filters.type)
      if (filters.asset_id) params.set('asset_id', String(filters.asset_id))
      if (filters.from) params.set('from', filters.from)
      if (filters.to) params.set('to', filters.to)

      const { data } = await api.get<Transaction[]>(`/transactions?${params}`)
      return data
    },
  })
}

export function useTransaction(id: number) {
  return useQuery({
    queryKey: ['transactions', id],
    queryFn: async () => {
      const { data } = await api.get<Transaction>(`/transactions/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (transaction: TransactionCreate) => {
      const { data } = await api.post<Transaction>('/transactions', transaction)
      return data
    },
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
      // Invalidate portfolio summary and dividends
      void queryClient.invalidateQueries({ queryKey: ['portfolios', variables.portfolio_id, 'summary'] })
      void queryClient.invalidateQueries({ queryKey: ['portfolios', variables.portfolio_id, 'dividends'] })
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...transaction }: TransactionUpdate & { id: number }) => {
      const { data } = await api.put<Transaction>(`/transactions/${id}`, transaction)
      return data
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
      // Invalidate portfolio summary and dividends
      void queryClient.invalidateQueries({ queryKey: ['portfolios', data.portfolio_id, 'summary'] })
      void queryClient.invalidateQueries({ queryKey: ['portfolios', data.portfolio_id, 'dividends'] })
    },
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, portfolioId }: { id: number; portfolioId: number }) => {
      await api.delete(`/transactions/${id}`)
      return portfolioId
    },
    onSuccess: (portfolioId) => {
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
      // Invalidate portfolio summary and dividends
      void queryClient.invalidateQueries({ queryKey: ['portfolios', portfolioId, 'summary'] })
      void queryClient.invalidateQueries({ queryKey: ['portfolios', portfolioId, 'dividends'] })
    },
  })
}

export function useBulkCreateTransactions() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (transactions: TransactionCreate[]) => {
      const { data } = await api.post<Transaction[]>('/transactions/bulk', transactions)
      return data
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
      // Invalidate portfolio summaries for all affected portfolios
      const portfolioIds = [...new Set(data.map(t => t.portfolio_id))]
      portfolioIds.forEach(portfolioId => {
        void queryClient.invalidateQueries({ queryKey: ['portfolios', portfolioId, 'summary'] })
        void queryClient.invalidateQueries({ queryKey: ['portfolios', portfolioId, 'dividends'] })
      })
    },
  })
}
