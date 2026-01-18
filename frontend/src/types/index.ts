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
  asset_currency: string       // Native currency of the asset (e.g., USD for US stocks)
  quantity: string
  average_cost: string         // In asset's native currency
  total_cost_basis: string     // In portfolio's base currency
  total_dividends: string      // In portfolio's base currency
  total_dividends_native: string // In asset's native currency
  realized_pnl: string
  yield_on_cost: string
}

export interface CashBalance {
  currency: string
  amount: string             // Amount in native currency
  amount_in_base: string     // Amount converted to portfolio base currency
  fx_rate: string | null     // FX rate used for conversion (null if base currency)
}

export interface PortfolioSummary {
  portfolio_id: number
  currency: string           // Portfolio base currency
  total_cost_basis: string
  cash_balance: string       // Total cash in base currency
  cash_balances: CashBalance[] // Per-currency breakdown
  total_value: string
  total_dividends: string
  total_realized_pnl: string
  total_fees: string         // All-time fees in base currency
  total_taxes: string        // All-time taxes in base currency
  positions: PositionSummary[]
}

export interface DividendByGroup {
  key: string
  amount: string
}

export interface MonthlyDividend {
  month: string
  total: string
  by_group: DividendByGroup[]
}

export type DividendPeriod = 'last_12_months' | 'all_time'
export type DividendSmoothing = 'none' | 'ttm'
export type CostsPeriod = 'all_time' | 'ttm'

export interface DividendSummaryResponse {
  portfolio_id: number
  period: string
  period_label: string
  smoothing: string
  year: number | null
  months: MonthlyDividend[]
  total_period: string
}

export interface CostsSummaryResponse {
  portfolio_id: number
  period: string
  period_label: string
  total_fees: string
  total_taxes: string
  total_costs: string
}

// Import preview types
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

// Broker Connection types
export interface BrokerConnection {
  id: number
  broker: string
  display_name: string | null
  is_active: boolean
  last_sync_at: string | null
  last_error: string | null
  created_at: string
}

export interface PortfolioBrokerLink {
  id: number
  portfolio_id: number
  broker_connection_id: number
  broker_account_id: string | null
  auto_sync_enabled: boolean
  last_sync_at: string | null
  created_at: string
}

export interface SaxoAuthUrl {
  auth_url: string
  state: string
  connection_id: number
}

export interface SaxoInitRequest {
  app_key: string
  app_secret: string
}

// Broker Account types for import
export interface BrokerAccount {
  account_key: string
  account_id: string
  display_name: string
  currency: string
  is_linked: boolean
  linked_portfolio_id: number | null
}

export interface ImportAccountRequest {
  account_key: string
  account_id: string
  name: string
  account_type: string
  currency: string
}

export interface ImportedPortfolio {
  portfolio_id: number
  portfolio_name: string
  broker_account_id: string
  link_id: number
  transactions_imported: number
  transactions_skipped: number
}

export interface SyncResult {
  portfolio_id: number
  portfolio_name: string
  synced_count: number
  skipped_count: number
  error_count: number
  errors: string[]
}
