import { Button } from 'react-aria-components'
import { Pencil, Trash2, Calendar, Landmark, TrendingUp, Wallet, Activity, FileSpreadsheet } from 'lucide-react'
import { PORTFOLIO_TYPES, type Portfolio } from '@/types'
import { formatDate } from '@/lib/utils'

interface PortfolioHeroHeaderProps {
  portfolio: Portfolio
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
  onBulkEntry: () => void
}

export function PortfolioHeroHeader({ portfolio, onEdit, onDelete, onBulkEntry }: PortfolioHeroHeaderProps) {
  const accountTypeLabel = PORTFOLIO_TYPES.find(t => t.value === portfolio.account_type)?.label ?? portfolio.account_type

  return (
    <div className="relative overflow-hidden bg-surface border border-border rounded-xl">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-accent/5 rounded-full blur-2xl" />
      </div>

      <div className="relative p-5 lg:p-6">
        {/* Header with title and actions */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-primary-muted text-primary rounded-full text-[10px] font-semibold uppercase tracking-wider">
              <Wallet className="w-3 h-3" />
              {accountTypeLabel}
            </div>

            <h1 className="font-display text-3xl lg:text-4xl text-foreground primary-accent">
              {portfolio.name}
            </h1>

            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Landmark className="w-4 h-4" />
                <span>{portfolio.broker}</span>
              </div>
              {portfolio.opened_at && (
                <>
                  <span className="text-border">•</span>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>{formatDate(portfolio.opened_at)}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              onPress={onBulkEntry}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-accent text-accent-foreground rounded-lg hover:bg-accent/80 transition-colors pressed:scale-[0.98]"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden sm:inline">Saisie en lot</span>
            </Button>
            <Button
              onPress={onEdit}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors pressed:scale-[0.98]"
            >
              <Pencil className="w-4 h-4" />
              <span className="hidden sm:inline">Modifier</span>
            </Button>
            <Button
              onPress={onDelete}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-negative bg-negative-muted rounded-lg hover:bg-negative/20 transition-colors pressed:scale-[0.98]"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Supprimer</span>
            </Button>
          </div>
        </div>

        {/* Stats Grid - more compact */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-muted/50 rounded-lg p-3 border border-border-subtle">
            <div className="flex items-center gap-1.5 text-muted-foreground text-[10px] uppercase tracking-wider mb-1">
              <TrendingUp className="w-3 h-3" />
              Devise
            </div>
            <p className="font-display text-xl text-foreground">{portfolio.currency}</p>
          </div>

          <div className="bg-muted/50 rounded-lg p-3 border border-border-subtle">
            <div className="flex items-center gap-1.5 text-muted-foreground text-[10px] uppercase tracking-wider mb-1">
              <Activity className="w-3 h-3" />
              Statut
            </div>
            <p className="font-display text-xl text-positive">Actif</p>
          </div>

          <div className="bg-primary-muted rounded-lg p-3 border border-primary/20">
            <div className="flex items-center gap-1.5 text-primary text-[10px] uppercase tracking-wider mb-1">
              <Wallet className="w-3 h-3" />
              Type
            </div>
            <p className="font-display text-xl text-primary">{accountTypeLabel}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
