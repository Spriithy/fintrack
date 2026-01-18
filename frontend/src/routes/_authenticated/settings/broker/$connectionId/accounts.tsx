'use client'

import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  Loader2,
  CheckCircle2,
  ArrowLeft,
  Building2,
  ChevronRight,
} from 'lucide-react'
import { useBrokerAccounts, useImportBrokerAccounts } from '@/hooks/useBrokerConnections'
import type { BrokerAccount, ImportAccountRequest, PortfolioType } from '@/types'
import { PORTFOLIO_TYPES } from '@/types'

export const Route = createFileRoute(
  '/_authenticated/settings/broker/$connectionId/accounts'
)({
  component: BrokerAccountsPage,
})

interface AccountSelection {
  account_key: string
  account_id: string
  name: string
  account_type: PortfolioType
  currency: string
  selected: boolean
}

function BrokerAccountsPage() {
  const navigate = useNavigate()
  const { connectionId } = Route.useParams()
  const connectionIdNum = parseInt(connectionId, 10)

  const { data: accounts, isLoading, error } = useBrokerAccounts(connectionIdNum)
  const importAccounts = useImportBrokerAccounts()

  const [selections, setSelections] = useState<Map<string, AccountSelection>>(new Map())
  const [importStatus, setImportStatus] = useState<'idle' | 'importing' | 'success'>('idle')
  const [importResults, setImportResults] = useState<
    { portfolio_name: string; transactions_imported: number }[]
  >([])

  // Initialize selections when accounts load
  if (accounts && selections.size === 0) {
    const initial = new Map<string, AccountSelection>()
    for (const account of accounts) {
      if (!account.is_linked) {
        initial.set(account.account_key, {
          account_key: account.account_key,
          account_id: account.account_id,
          name: `Saxo ${account.account_id}`,
          account_type: 'CTO',
          currency: account.currency,
          selected: false,
        })
      }
    }
    setSelections(initial)
  }

  const toggleSelection = (accountKey: string) => {
    setSelections((prev) => {
      const newMap = new Map(prev)
      const selection = newMap.get(accountKey)
      if (selection) {
        newMap.set(accountKey, { ...selection, selected: !selection.selected })
      }
      return newMap
    })
  }

  const updateSelectionField = (
    accountKey: string,
    field: 'name' | 'account_type',
    value: string
  ) => {
    setSelections((prev) => {
      const newMap = new Map(prev)
      const selection = newMap.get(accountKey)
      if (selection) {
        newMap.set(accountKey, { ...selection, [field]: value })
      }
      return newMap
    })
  }

  const selectedCount = Array.from(selections.values()).filter((s) => s.selected).length

  const handleImport = async () => {
    const toImport: ImportAccountRequest[] = Array.from(selections.values())
      .filter((s) => s.selected)
      .map((s) => ({
        account_key: s.account_key,
        account_id: s.account_id,
        name: s.name,
        account_type: s.account_type,
        currency: s.currency,
      }))

    if (toImport.length === 0) return

    setImportStatus('importing')

    try {
      const results = await importAccounts.mutateAsync({
        connectionId: connectionIdNum,
        accounts: toImport,
      })

      setImportResults(
        results.map((r) => ({
          portfolio_name: r.portfolio_name,
          transactions_imported: r.transactions_imported,
        }))
      )
      setImportStatus('success')

      // Redirect after showing success
      setTimeout(() => {
        navigate({ to: '/portfolios' })
      }, 2000)
    } catch {
      setImportStatus('idle')
    }
  }

  const handleSkip = () => {
    navigate({ to: '/settings' })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Chargement des comptes...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center max-w-md px-6">
          <div className="w-16 h-16 rounded-full bg-negative-muted flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-negative" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            Erreur de chargement
          </h2>
          <p className="text-muted-foreground mb-4">
            Impossible de charger les comptes du courtier.
          </p>
          <button
            onClick={() => navigate({ to: '/settings' })}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors"
          >
            Retour aux parametres
          </button>
        </div>
      </div>
    )
  }

  if (importStatus === 'success') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center max-w-md px-6">
          <div className="w-16 h-16 rounded-full bg-positive-muted flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-positive" />
          </div>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            Import termine
          </h2>
          <div className="space-y-2 mb-4">
            {importResults.map((result, idx) => (
              <p key={idx} className="text-muted-foreground">
                <span className="text-foreground font-medium">{result.portfolio_name}</span>
                {' - '}
                {result.transactions_imported} transaction{result.transactions_imported !== 1 ? 's' : ''} importee{result.transactions_imported !== 1 ? 's' : ''}
              </p>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Redirection vers vos portfolios...
          </p>
        </div>
      </div>
    )
  }

  if (importStatus === 'importing') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin mx-auto mb-4 text-primary" />
          <h2 className="text-lg font-semibold text-foreground mb-2">
            Import en cours...
          </h2>
          <p className="text-muted-foreground">
            Synchronisation des transactions depuis Saxo Bank.
            <br />
            Cette operation peut prendre quelques instants.
          </p>
        </div>
      </div>
    )
  }

  const availableAccounts = accounts?.filter((a) => !a.is_linked) ?? []
  const linkedAccounts = accounts?.filter((a) => a.is_linked) ?? []

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <button
        onClick={handleSkip}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Retour aux parametres
      </button>

      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-foreground mb-2">
          Selectionnez les comptes a importer
        </h1>
        <p className="text-muted-foreground">
          Choisissez les comptes Saxo Bank que vous souhaitez synchroniser avec
          FinTrack. Les transactions seront automatiquement importees.
        </p>
      </div>

      {/* Available accounts */}
      {availableAccounts.length > 0 && (
        <div className="space-y-4 mb-8">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Comptes disponibles
          </h2>
          {availableAccounts.map((account) => {
            const selection = selections.get(account.account_key)
            if (!selection) return null

            return (
              <AccountCard
                key={account.account_key}
                account={account}
                selection={selection}
                onToggle={() => toggleSelection(account.account_key)}
                onUpdateName={(name) =>
                  updateSelectionField(account.account_key, 'name', name)
                }
                onUpdateType={(type) =>
                  updateSelectionField(account.account_key, 'account_type', type)
                }
              />
            )
          })}
        </div>
      )}

      {/* Already linked accounts */}
      {linkedAccounts.length > 0 && (
        <div className="space-y-4 mb-8">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Comptes deja lies
          </h2>
          {linkedAccounts.map((account) => (
            <div
              key={account.account_key}
              className="p-4 border border-border rounded-xl bg-muted/20 opacity-60"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-muted/50 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-primary/50" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      {account.display_name}
                    </span>
                    <span className="px-2 py-0.5 text-xs bg-muted rounded-full text-muted-foreground">
                      {account.currency}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">Deja lie</p>
                </div>
                <CheckCircle2 className="w-5 h-5 text-positive" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-6 border-t border-border">
        <button
          onClick={handleSkip}
          className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          Ignorer
        </button>
        <button
          onClick={handleImport}
          disabled={selectedCount === 0 || importAccounts.isPending}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {importAccounts.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Import en cours...
            </>
          ) : (
            <>
              Importer {selectedCount > 0 ? `(${selectedCount})` : ''}
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  )
}

interface AccountCardProps {
  account: BrokerAccount
  selection: AccountSelection
  onToggle: () => void
  onUpdateName: (name: string) => void
  onUpdateType: (type: string) => void
}

function AccountCard({
  account,
  selection,
  onToggle,
  onUpdateName,
  onUpdateType,
}: AccountCardProps) {
  return (
    <div
      className={`
        p-4 border rounded-xl transition-all
        ${
          selection.selected
            ? 'border-primary bg-primary-muted/10'
            : 'border-border hover:border-border-hover'
        }
      `}
    >
      {/* Header row with checkbox */}
      <div className="flex items-start gap-4 mb-4">
        <button
          onClick={onToggle}
          className={`
            w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all
            ${
              selection.selected
                ? 'bg-primary border-primary'
                : 'border-border hover:border-primary/50'
            }
          `}
        >
          {selection.selected && (
            <svg
              className="w-3 h-3 text-primary-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={3}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">{account.display_name}</span>
            <span className="px-2 py-0.5 text-xs bg-muted rounded-full text-muted-foreground">
              {account.currency}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">ID: {account.account_id}</p>
        </div>
      </div>

      {/* Configuration fields (shown when selected) */}
      {selection.selected && (
        <div className="pl-9 space-y-3 pt-3 border-t border-border/50">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Nom du portfolio
            </label>
            <input
              type="text"
              value={selection.name}
              onChange={(e) => onUpdateName(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
              placeholder="Mon portfolio Saxo"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Type de compte
            </label>
            <select
              value={selection.account_type}
              onChange={(e) => onUpdateType(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
            >
              {PORTFOLIO_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  )
}
