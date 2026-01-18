'use client'

import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Loader2, ArrowLeft, ChevronRight } from 'lucide-react'
import { useBrokerAccounts, useImportBrokerAccounts, useUnlinkPortfolio, useSyncPortfolio } from '@/hooks/useBrokerConnections'
import type { BrokerAccount, ImportAccountRequest, PortfolioType } from '@/types'
import { AccountCard, type AccountSelection } from './AccountCard'
import { LinkedAccountCard } from './LinkedAccountCard'
import { ImportSuccess, ImportInProgress, LoadingState, ErrorState } from './status'

export const Route = createFileRoute(
  '/_authenticated/settings/broker/$connectionId/accounts'
)({
  component: BrokerAccountsPage,
})

function BrokerAccountsPage() {
  const navigate = useNavigate()
  const { connectionId } = Route.useParams()
  const connectionIdNum = parseInt(connectionId, 10)

  const { data: accounts, isLoading, error, refetch, isFetching } = useBrokerAccounts(connectionIdNum)
  const importAccounts = useImportBrokerAccounts()
  const unlinkPortfolio = useUnlinkPortfolio()
  const syncPortfolio = useSyncPortfolio()

  const [selections, setSelections] = useState<Map<string, AccountSelection>>(new Map())
  const [unlinkingAccountKey, setUnlinkingAccountKey] = useState<string | null>(null)
  const [importStatus, setImportStatus] = useState<'idle' | 'importing' | 'success'>('idle')
  const [importResults, setImportResults] = useState<{ portfolio_name: string; transactions_imported: number }[]>([])

  if (accounts && selections.size === 0) {
    const initial = new Map<string, AccountSelection>()
    for (const account of accounts) {
      if (!account.is_linked) {
        initial.set(account.account_key, {
          account_key: account.account_key,
          account_id: account.account_id,
          name: `Saxo ${account.account_id}`,
          account_type: 'CTO' as PortfolioType,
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
      if (selection) newMap.set(accountKey, { ...selection, selected: !selection.selected })
      return newMap
    })
  }

  const updateSelectionField = (accountKey: string, field: 'name' | 'account_type', value: string) => {
    setSelections((prev) => {
      const newMap = new Map(prev)
      const selection = newMap.get(accountKey)
      if (selection) newMap.set(accountKey, { ...selection, [field]: value })
      return newMap
    })
  }

  const selectedCount = Array.from(selections.values()).filter((s) => s.selected).length

  const handleImport = async () => {
    const toImport: ImportAccountRequest[] = Array.from(selections.values())
      .filter((s) => s.selected)
      .map((s) => ({ account_key: s.account_key, account_id: s.account_id, name: s.name, account_type: s.account_type, currency: s.currency }))
    if (toImport.length === 0) return
    setImportStatus('importing')
    try {
      const results = await importAccounts.mutateAsync({ connectionId: connectionIdNum, accounts: toImport })
      setImportResults(results.map((r) => ({ portfolio_name: r.portfolio_name, transactions_imported: r.transactions_imported })))
      setImportStatus('success')
      setTimeout(() => navigate({ to: '/portfolios' }), 2000)
    } catch {
      setImportStatus('idle')
    }
  }

  const handleSkip = () => navigate({ to: '/settings' })

  const handleUnlink = async (account: BrokerAccount) => {
    if (!account.linked_portfolio_id) return
    setUnlinkingAccountKey(account.account_key)
    try {
      await unlinkPortfolio.mutateAsync({ connectionId: connectionIdNum, portfolioId: account.linked_portfolio_id })
      setSelections(new Map())
      await refetch()
    } finally {
      setUnlinkingAccountKey(null)
    }
  }

  const handleSync = async (account: BrokerAccount) => {
    if (!account.linked_portfolio_id) return
    await syncPortfolio.mutateAsync({ connectionId: connectionIdNum, portfolioId: account.linked_portfolio_id })
  }

  if (isLoading || (isFetching && !accounts)) return <LoadingState />
  if (error) return <ErrorState onRetry={() => refetch()} onBack={handleSkip} isFetching={isFetching} />
  if (importStatus === 'success') return <ImportSuccess results={importResults} />
  if (importStatus === 'importing') return <ImportInProgress />

  const availableAccounts = accounts?.filter((a) => !a.is_linked) ?? []
  const linkedAccounts = accounts?.filter((a) => a.is_linked) ?? []

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <button onClick={handleSkip} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="w-4 h-4" />Retour aux parametres
      </button>

      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-foreground mb-2">Selectionnez les comptes a importer</h1>
        <p className="text-muted-foreground">Choisissez les comptes Saxo Bank que vous souhaitez synchroniser avec FinTrack.</p>
      </div>

      {availableAccounts.length > 0 && (
        <div className="space-y-4 mb-8">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Comptes disponibles</h2>
          {availableAccounts.map((account) => {
            const selection = selections.get(account.account_key)
            if (!selection) return null
            return (
              <AccountCard key={account.account_key} account={account} selection={selection}
                onToggle={() => toggleSelection(account.account_key)}
                onUpdateName={(name) => updateSelectionField(account.account_key, 'name', name)}
                onUpdateType={(type) => updateSelectionField(account.account_key, 'account_type', type)} />
            )
          })}
        </div>
      )}

      {linkedAccounts.length > 0 && (
        <div className="space-y-4 mb-8">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Comptes deja lies</h2>
          {linkedAccounts.map((account) => (
            <LinkedAccountCard key={account.account_key} account={account}
              isUnlinking={unlinkingAccountKey === account.account_key}
              isSyncing={syncPortfolio.isPending && syncPortfolio.variables.portfolioId === account.linked_portfolio_id}
              onSync={() => handleSync(account)} onUnlink={() => handleUnlink(account)} />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-6 border-t border-border">
        <button onClick={handleSkip} className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors">Ignorer</button>
        <button onClick={handleImport} disabled={selectedCount === 0 || importAccounts.isPending}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed">
          {importAccounts.isPending ? <><Loader2 className="w-4 h-4 animate-spin" />Import...</> : <>Importer {selectedCount > 0 ? `(${selectedCount})` : ''}<ChevronRight className="w-4 h-4" /></>}
        </button>
      </div>
    </div>
  )
}
