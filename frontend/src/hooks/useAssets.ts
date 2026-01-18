import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { Asset, AssetCreate, AssetUpdate } from '@/types'

interface AssetFilters {
  asset_type?: string
  search?: string
}

export function useAssets(filters: AssetFilters = {}) {
  return useQuery({
    queryKey: ['assets', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.asset_type) params.set('asset_type', filters.asset_type)
      if (filters.search) params.set('search', filters.search)

      const { data } = await api.get<Asset[]>(`/assets?${params}`)
      return data
    },
  })
}

export function useAsset(id: number) {
  return useQuery({
    queryKey: ['assets', id],
    queryFn: async () => {
      const { data } = await api.get<Asset>(`/assets/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (asset: AssetCreate) => {
      const { data } = await api.post<Asset>('/assets', asset)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })
}

export function useUpdateAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...asset }: AssetUpdate & { id: number }) => {
      const { data } = await api.put<Asset>(`/assets/${id}`, asset)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })
}

export function useDeleteAsset() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/assets/${id}`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
  })
}
