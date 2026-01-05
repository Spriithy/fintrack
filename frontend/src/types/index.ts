export interface User {
  id: number
  username: string
  email: string | null
  created_at: string
}

export interface Portfolio {
  id: number
  user_id: number
  name: string
  broker: string
  currency: string
  created_at: string
  updated_at: string
}

export interface Transaction {
  id: number
  portfolio_id: number
  date: string
  type: TransactionType
  symbol: string | null
  quantity: string | null
  price: string | null
  amount: string
  currency: string
  fees: string
  notes: string | null
  created_at: string
  updated_at: string
}

export type TransactionType = 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAWAL' | 'FEE'

export interface AuthTokens {
  access_token: string
  token_type: string
}

export interface PortfolioCreate {
  name: string
  broker: string
  currency?: string
}

export interface TransactionCreate {
  portfolio_id: number
  date: string
  type: TransactionType
  symbol?: string | null
  quantity?: string | null
  price?: string | null
  amount: string
  currency?: string
  fees?: string
  notes?: string | null
}
