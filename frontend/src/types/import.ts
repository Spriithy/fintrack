import type { TransactionType } from './transaction'

export interface PreviewItem {
  row_number: number
  transaction_type: TransactionType
  execution_date: string
  symbol: string | null
  quantity: string | null
  price: string | null
  amount: string
  currency: string
  fees: string
  taxes: string
  fx_rate: string | null
  notes: string | null
  asset_exists: boolean
  isin: string | null
}

export interface OpenPosition {
  symbol: string
  quantity: string
  currency: string
  cost_basis: string
  market_value: string
  unrealized_pnl: string
}

export interface CashSummary {
  currency: string
  ending_cash: string
  total_deposits: string
  total_withdrawals: string
  total_dividends: string
  total_withholding_tax: string
  total_commissions: string
}

export interface PreviewResult {
  total_rows: number
  items: PreviewItem[]
  new_assets: string[]
  errors: string[]
  open_positions: OpenPosition[]
  cash_summary: CashSummary[]
}

export interface ImportResultItem {
  row_number: number
  status: 'success' | 'error' | 'skipped'
  transaction_type: string
  symbol: string | null
  amount: string
  error_message: string | null
}

export interface ImportResult {
  total_rows: number
  success_count: number
  error_count: number
  skipped_count: number
  items: ImportResultItem[]
  created_assets: string[]
  created_transaction_ids: number[]
}
