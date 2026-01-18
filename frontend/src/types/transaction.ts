import type { Asset } from './asset'

export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'BUY' | 'SELL' | 'DIVIDEND' | 'INTEREST' | 'FEE' | 'OPTION_PREMIUM' | 'FOREX' | 'TRANSFER'

export const TRANSACTION_TYPES: { value: TransactionType; label: string }[] = [
  { value: 'DEPOSIT', label: 'Dépôt' },
  { value: 'WITHDRAWAL', label: 'Retrait' },
  { value: 'BUY', label: 'Achat' },
  { value: 'SELL', label: 'Vente' },
  { value: 'DIVIDEND', label: 'Dividende' },
  { value: 'INTEREST', label: 'Intérêts' },
  { value: 'FEE', label: 'Frais' },
  { value: 'OPTION_PREMIUM', label: 'Prime option' },
  { value: 'FOREX', label: 'Change' },
  { value: 'TRANSFER', label: 'Transfert' },
]

export interface Transaction {
  id: number
  portfolio_id: number
  asset_id: number | null
  type: TransactionType
  execution_date: string
  ex_date: string | null
  quantity: string | null
  price: string | null
  amount: string
  currency: string
  fees: string
  taxes: string
  fx_rate: string | null
  notes: string | null
  created_at: string
  updated_at: string
  asset: Asset | null
}

export interface TransactionCreate {
  portfolio_id: number
  type: TransactionType
  execution_date: string
  ex_date?: string | null
  asset_id?: number | null
  quantity?: string | null
  price?: string | null
  amount: string
  currency?: string
  fees?: string
  taxes?: string
  fx_rate?: string | null
  notes?: string | null
}

export interface TransactionUpdate {
  type?: TransactionType
  execution_date?: string
  ex_date?: string | null
  asset_id?: number | null
  quantity?: string | null
  price?: string | null
  amount?: string
  currency?: string
  fees?: string
  taxes?: string
  fx_rate?: string | null
  notes?: string | null
}
