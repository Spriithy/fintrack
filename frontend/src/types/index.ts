export interface User {
  id: number
  username: string
  email: string | null
  created_at: string
}

// Portfolio types
export type PortfolioType = 'PEA' | 'CTO' | 'AV' | 'Livret A' | 'PEE' | 'PER' | 'Autre'

export const PORTFOLIO_TYPES: { value: PortfolioType; label: string }[] = [
  { value: 'PEA', label: 'PEA' },
  { value: 'CTO', label: 'Compte-Titres Ordinaire' },
  { value: 'AV', label: 'Assurance Vie' },
  { value: 'Livret A', label: 'Livret A' },
  { value: 'PEE', label: "Plan d'Épargne Entreprise" },
  { value: 'PER', label: "Plan d'Épargne Retraite" },
  { value: 'Autre', label: 'Autre' },
]

export interface Portfolio {
  id: number
  user_id: number
  name: string
  broker: string
  account_type: string
  currency: string
  opened_at: string | null
  created_at: string
  updated_at: string
}

export interface PortfolioCreate {
  name: string
  broker: string
  account_type: string
  currency?: string
  opened_at?: string | null
}

export interface PortfolioUpdate {
  name?: string
  broker?: string
  account_type?: string
  currency?: string
  opened_at?: string | null
}

// Asset types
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

// Asset Event types (for splits)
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

// Transaction/Operation types
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'BUY' | 'SELL' | 'DIVIDEND' | 'INTEREST' | 'FEE'

export const TRANSACTION_TYPES: { value: TransactionType; label: string }[] = [
  { value: 'DEPOSIT', label: 'Dépôt' },
  { value: 'WITHDRAWAL', label: 'Retrait' },
  { value: 'BUY', label: 'Achat' },
  { value: 'SELL', label: 'Vente' },
  { value: 'DIVIDEND', label: 'Dividende' },
  { value: 'INTEREST', label: 'Intérêts' },
  { value: 'FEE', label: 'Frais' },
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
  notes?: string | null
}

// Auth types
export interface AuthTokens {
  access_token: string
  token_type: string
}

// Portfolio Summary types
export interface PositionSummary {
  asset_id: number
  symbol: string
  name: string
  asset_type: string
  quantity: string
  average_cost: string
  total_cost_basis: string
  total_dividends: string
  realized_pnl: string
  yield_on_cost: string
}

export interface PortfolioSummary {
  portfolio_id: number
  currency: string
  total_cost_basis: string
  cash_balance: string
  total_value: string
  total_dividends: string
  total_realized_pnl: string
  positions: PositionSummary[]
}

export interface AssetDividend {
  asset_id: number
  symbol: string
  amount: string
}

export interface MonthlyDividend {
  month: string
  total: string
  by_asset: AssetDividend[]
}

export interface DividendSummaryResponse {
  portfolio_id: number
  year: number
  months: MonthlyDividend[]
  total_year: string
}
