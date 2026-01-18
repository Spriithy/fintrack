import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type {
  BrokerConnection,
  PortfolioBrokerLink,
  SaxoAuthUrl,
  SaxoInitRequest,
  BrokerAccount,
  ImportAccountRequest,
  ImportedPortfolio,
  SyncResult,
} from '@/types'

export function useBrokerConnections() {
  return useQuery({
    queryKey: ['broker-connections'],
    queryFn: async () => {
      const { data } = await api.get<BrokerConnection[]>('/broker-connections')
      return data
    },
  })
}

export function useBrokerConnection(id: number) {
  return useQuery({
    queryKey: ['broker-connections', id],
    queryFn: async () => {
      const { data } = await api.get<BrokerConnection>(`/broker-connections/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useSaxoInit() {
  return useMutation({
    mutationFn: async (credentials: SaxoInitRequest) => {
      const { data } = await api.post<SaxoAuthUrl>('/broker-connections/saxo/init', credentials)
      return data
    },
  })
}

export function useSaxoCallback() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ code, state, connectionId }: { code: string; state: string; connectionId: number }) => {
      const { data } = await api.post<BrokerConnection>('/broker-connections/saxo/callback', {
        code,
        state,
        connection_id: connectionId,
      })
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['broker-connections'] })
    },
  })
}

export function useDeleteBrokerConnection() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (connectionId: number) => {
      await api.delete(`/broker-connections/${connectionId}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['broker-connections'] })
    },
  })
}

export function useLinkPortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      connectionId,
      portfolioId,
      brokerAccountId,
      autoSyncEnabled,
    }: {
      connectionId: number
      portfolioId: number
      brokerAccountId?: string
      autoSyncEnabled?: boolean
    }) => {
      const { data } = await api.post<PortfolioBrokerLink>(
        `/broker-connections/${connectionId}/link-portfolio`,
        {
          portfolio_id: portfolioId,
          broker_account_id: brokerAccountId,
          auto_sync_enabled: autoSyncEnabled ?? false,
        }
      )
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['broker-connections'] })
      void queryClient.invalidateQueries({ queryKey: ['portfolios'] })
    },
  })
}

export function useUnlinkPortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      connectionId,
      portfolioId,
    }: {
      connectionId: number
      portfolioId: number
    }) => {
      await api.delete(`/broker-connections/${connectionId}/link-portfolio/${portfolioId}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['broker-connections'] })
      void queryClient.invalidateQueries({ queryKey: ['portfolios'] })
    },
  })
}

export function useLinkedPortfolios(connectionId: number) {
  return useQuery({
    queryKey: ['broker-connections', connectionId, 'linked-portfolios'],
    queryFn: async () => {
      const { data } = await api.get<PortfolioBrokerLink[]>(
        `/broker-connections/${connectionId}/linked-portfolios`
      )
      return data
    },
    enabled: !!connectionId,
  })
}

export function useBrokerAccounts(connectionId: number) {
  return useQuery({
    queryKey: ['broker-connections', connectionId, 'accounts'],
    queryFn: async () => {
      const { data } = await api.get<BrokerAccount[]>(
        `/broker-connections/${connectionId}/accounts`
      )
      return data
    },
    enabled: !!connectionId,
  })
}

export function useImportBrokerAccounts() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      connectionId,
      accounts,
    }: {
      connectionId: number
      accounts: ImportAccountRequest[]
    }) => {
      const { data } = await api.post<ImportedPortfolio[]>(
        `/broker-connections/${connectionId}/import-accounts`,
        { accounts }
      )
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['broker-connections'] })
      void queryClient.invalidateQueries({ queryKey: ['portfolios'] })
    },
  })
}

export function useSyncPortfolio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      connectionId,
      portfolioId,
    }: {
      connectionId: number
      portfolioId: number
    }) => {
      const { data } = await api.post<SyncResult>(
        `/broker-connections/${connectionId}/portfolios/${portfolioId}/sync`
      )
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['broker-connections'] })
      void queryClient.invalidateQueries({ queryKey: ['portfolios'] })
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
    },
  })
}
