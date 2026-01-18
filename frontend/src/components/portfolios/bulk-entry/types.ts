import type { TransactionType, AssetType } from '@/types'

export interface RowData {
  id: string
  type: TransactionType
  execution_date: string
  asset_symbol: string
  asset_type: AssetType
  quantity: string
  price: string
  amount: string
  currency: string
  fees: string
  taxes: string
  notes: string
  errors: string[]
  isValid: boolean
}

export const TRANSACTION_TYPES_WITH_ASSET: TransactionType[] = ['BUY', 'SELL', 'DIVIDEND']
export const TRANSACTION_TYPES_WITH_QTY_PRICE: TransactionType[] = ['BUY', 'SELL']

export function createEmptyRow(currency: string): RowData {
  return {
    id: crypto.randomUUID(),
    type: 'BUY',
    execution_date: new Date().toISOString().split('T')[0],
    asset_symbol: '',
    asset_type: 'STOCK',
    quantity: '',
    price: '',
    amount: '',
    currency,
    fees: '0',
    taxes: '0',
    notes: '',
    errors: [],
    isValid: false,
  }
}
