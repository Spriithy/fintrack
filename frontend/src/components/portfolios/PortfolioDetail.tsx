import { Button } from 'react-aria-components'
import { ArrowLeft, Pencil, Trash2, Calendar, Landmark, TrendingUp, Wallet, Activity, FileSpreadsheet } from 'lucide-react'
import { PORTFOLIO_TYPES, type Portfolio } from '@/types'
import { formatDate } from '@/lib/utils'
import { TransactionsTable } from './TransactionsTable'

interface PortfolioDetailProps {
  portfolio: Portfolio
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
  onBulkEntry: () => void
}

export function PortfolioDetail({ portfolio, onBack, onEdit, onDelete, onBulkEntry }: PortfolioDetailProps) {
  const accountTypeLabel = PORTFOLIO_TYPES.find(t => t.value === portfolio.account_type)?.label ?? portfolio.account_type

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-surface border border-border rounded-2xl">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-accent/5 rounded-full blur-2xl" />
        </div>

        <div className="relative p-6 lg:p-8">
          {/* Top Navigation */}
          <div className="flex items-center justify-between mb-8">
            <Button
              onPress={onBack}
              className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted rounded-lg transition-all group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Portefeuilles</span>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                onPress={onEdit}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors pressed:scale-[0.98]"
              >
                <Pencil className="w-4 h-4" />
                <span className="hidden sm:inline">Modifier</span>
              </Button>
              <Button
                onPress={onDelete}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-negative bg-negative-muted rounded-lg hover:bg-negative/20 transition-colors pressed:scale-[0.98]"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Supprimer</span>
              </Button>
            </div>
          </div>

          {/* Portfolio Identity */}
          <div className="grid lg:grid-cols-2 gap-8 items-end">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-muted text-primary rounded-full text-xs font-semibold uppercase tracking-wider">
                <Wallet className="w-3.5 h-3.5" />
                {accountTypeLabel}
              </div>

              <h1 className="font-display text-4xl lg:text-5xl text-foreground gold-accent pb-2">
                {portfolio.name}
              </h1>

              <div className="flex items-center gap-3 text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Landmark className="w-4 h-4" />
                  <span>{portfolio.broker}</span>
                </div>
                {portfolio.opened_at && (
                  <>
                    <span className="text-border">•</span>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>Ouvert le {formatDate(portfolio.opened_at)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-muted/50 rounded-xl p-4 border border-border-subtle">
                <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-2">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Devise
                </div>
                <p className="font-display text-2xl text-foreground">{portfolio.currency}</p>
              </div>

              <div className="bg-muted/50 rounded-xl p-4 border border-border-subtle">
                <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-2">
                  <Activity className="w-3.5 h-3.5" />
                  Statut
                </div>
                <p className="font-display text-2xl text-positive">Actif</p>
              </div>

              <div className="bg-primary-muted rounded-xl p-4 border border-primary/20">
                <div className="flex items-center gap-2 text-primary text-xs uppercase tracking-wider mb-2">
                  <Wallet className="w-3.5 h-3.5" />
                  Type
                </div>
                <p className="font-display text-2xl text-primary">{accountTypeLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-2xl text-foreground">Opérations</h2>
            <p className="text-sm text-muted-foreground">Historique des transactions de ce portefeuille</p>
          </div>
          <Button
            onPress={onBulkEntry}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-accent text-accent-foreground rounded-lg hover:bg-accent/80 transition-colors pressed:scale-[0.98]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Saisie en lot</span>
          </Button>
        </div>

        <TransactionsTable portfolioId={portfolio.id} currency={portfolio.currency} />
      </div>
    </div>
  )
}
