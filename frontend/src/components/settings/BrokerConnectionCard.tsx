import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Building2, Trash2, AlertCircle, CheckCircle2, RefreshCw, Settings2, Loader2 } from 'lucide-react'
import type { BrokerConnection } from '@/types'
import { useLinkedPortfolios, useSyncPortfolio } from '@/hooks/useBrokerConnections'

const BROKER_NAMES: Record<string, string> = {
  saxo: 'Saxo Bank',
  ibkr: 'Interactive Brokers',
}

interface BrokerConnectionCardProps {
  connection: BrokerConnection
  onDelete: () => void
}

export function BrokerConnectionCard({
  connection,
  onDelete,
}: BrokerConnectionCardProps) {
  const navigate = useNavigate()
  const brokerName = BROKER_NAMES[connection.broker] || connection.broker
  const { data: linkedPortfolios } = useLinkedPortfolios(connection.id)
  const syncPortfolio = useSyncPortfolio()
  const [syncingPortfolioId, setSyncingPortfolioId] = useState<number | null>(null)

  const handleManageAccounts = () => {
    void navigate({
      to: '/settings/broker/$connectionId/accounts',
      params: { connectionId: String(connection.id) },
    })
  }

  const handleSyncAll = async () => {
    if (!linkedPortfolios || linkedPortfolios.length === 0) return

    for (const link of linkedPortfolios) {
      setSyncingPortfolioId(link.portfolio_id)
      try {
        await syncPortfolio.mutateAsync({
          connectionId: connection.id,
          portfolioId: link.portfolio_id,
        })
      } catch {
        // Continue syncing other portfolios even if one fails
      }
    }
    setSyncingPortfolioId(null)
  }

  const isSyncing = syncingPortfolioId !== null || syncPortfolio.isPending
  const hasLinkedPortfolios = linkedPortfolios && linkedPortfolios.length > 0

  return (
    <div className="p-4 bg-muted/30 border border-border rounded-lg">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-lg bg-primary-muted flex items-center justify-center flex-shrink-0">
          <Building2 className="w-6 h-6 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <h3 className="font-medium text-foreground truncate">{brokerName}</h3>
            {connection.is_active ? (
              <CheckCircle2 className="w-4 h-4 text-positive flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-negative flex-shrink-0" />
            )}
          </div>
          <p className="text-sm text-muted-foreground truncate">
            {connection.display_name ?? 'Compte connecte'}
          </p>
          {hasLinkedPortfolios && (
            <p className="text-xs text-muted-foreground mt-1">
              {linkedPortfolios.length} portfolio{linkedPortfolios.length > 1 ? 's' : ''} lie{linkedPortfolios.length > 1 ? 's' : ''}
            </p>
          )}
          {connection.last_error && (
            <p className="text-xs text-negative mt-1 truncate" title={connection.last_error}>
              {connection.last_error}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {connection.is_active && (
            <>
              <button
                onClick={handleManageAccounts}
                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                title="Gerer les comptes"
              >
                <Settings2 className="w-4 h-4" />
              </button>
              {hasLinkedPortfolios && (
                <button
                  onClick={handleSyncAll}
                  disabled={isSyncing}
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
                  title="Synchroniser"
                >
                  {isSyncing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                </button>
              )}
            </>
          )}
          <button
            onClick={onDelete}
            className="p-2 text-muted-foreground hover:text-negative hover:bg-negative-muted/20 rounded-lg transition-colors"
            title="Supprimer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
