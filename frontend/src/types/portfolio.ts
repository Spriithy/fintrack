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

export interface PositionSummary {
  asset_id: number
  symbol: string
  name: string
  asset_type: string
  asset_currency: string
  quantity: string
  average_cost: string
  total_cost_basis: string
  total_dividends: string
  total_dividends_native: string
  realized_pnl: string
  yield_on_cost: string
}

export interface CashBalance {
  currency: string
  amount: string
  amount_in_base: string
  fx_rate: string | null
}

export interface PortfolioSummary {
  portfolio_id: number
  currency: string
  total_cost_basis: string
  cash_balance: string
  cash_balances: CashBalance[]
  total_value: string
  total_dividends: string
  total_realized_pnl: string
  total_fees: string
  total_taxes: string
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
