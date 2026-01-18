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
