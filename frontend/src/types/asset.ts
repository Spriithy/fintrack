export type AssetType = 'STOCK' | 'ETF' | 'BOND' | 'OPTION' | 'CRYPTO' | 'FUND' | 'OTHER'

export const ASSET_TYPES: { value: AssetType; label: string }[] = [
  { value: 'STOCK', label: 'Action' },
  { value: 'ETF', label: 'ETF' },
  { value: 'BOND', label: 'Obligation' },
  { value: 'OPTION', label: 'Option' },
  { value: 'CRYPTO', label: 'Crypto' },
  { value: 'FUND', label: 'Fonds' },
  { value: 'OTHER', label: 'Autre' },
]

export interface Asset {
  id: number
  symbol: string
  name: string
  asset_type: string
  currency: string
  isin: string | null
  exchange: string | null
  created_at: string
  updated_at: string
}

export interface AssetCreate {
  symbol: string
  name: string
  asset_type: string
  currency?: string
  isin?: string | null
  exchange?: string | null
}

export interface AssetUpdate {
  symbol?: string
  name?: string
  asset_type?: string
  currency?: string
  isin?: string | null
  exchange?: string | null
}

export type AssetEventType = 'SPLIT' | 'REVERSE_SPLIT' | 'SYMBOL_CHANGE'

export interface AssetEvent {
  id: number
  asset_id: number
  event_type: string
  effective_date: string
  ratio_from: number
  ratio_to: number
  notes: string | null
  created_at: string
}
