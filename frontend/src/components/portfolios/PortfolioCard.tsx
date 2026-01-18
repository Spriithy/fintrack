import { Button } from 'react-aria-components'
import { Pencil, Trash2, ChevronRight, Calendar, Landmark } from 'lucide-react'
import { PORTFOLIO_TYPES, type Portfolio } from '@/types'
import { formatDate } from '@/lib/utils'

interface PortfolioCardProps {
  portfolio: Portfolio
  onClick: () => void
  onEdit: () => void
  onDelete: () => void
}

export function PortfolioCard({ portfolio, onClick, onEdit, onDelete }: PortfolioCardProps) {
  const accountTypeLabel = PORTFOLIO_TYPES.find(t => t.value === portfolio.account_type)?.label ?? portfolio.account_type

  const handleCardClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    onClick()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }

  // Get a color based on account type
  const getAccountTypeColor = (type: string) => {
    switch (type) {
      case 'PEA':
        return 'bg-positive-muted text-positive'
      case 'PEA_PME':
        return 'bg-accent-muted text-accent'
      case 'CTO':
        return 'bg-muted text-muted-foreground'
      case 'ASSURANCE_VIE':
        return 'bg-primary/10 text-primary'
      default:
        return 'bg-muted text-muted-foreground'
    }
  }

  return (
    <div
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Voir le portfolio ${portfolio.name}`}
      className="group relative bg-surface border border-border rounded-xl p-5 cursor-pointer transition-all duration-200 hover:border-primary/30 hover:shadow-lg hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      {/* Decorative corner accent */}
      <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden rounded-tr-xl">
        <div className="absolute top-0 right-0 w-24 h-24 -translate-y-12 translate-x-12 bg-gradient-to-br from-accent/5 to-transparent rotate-45" />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-xl text-foreground truncate group-hover:text-primary transition-colors">
            {portfolio.name}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
            <Landmark className="w-3.5 h-3.5" />
            <span className="truncate">{portfolio.broker}</span>
          </div>
        </div>
        <span className={`badge px-2.5 py-1 rounded-md text-xs ${getAccountTypeColor(portfolio.account_type)}`}>
          {accountTypeLabel}
        </span>
      </div>

      {/* Details */}
      <div className="space-y-3 mb-5">
        <div className="flex items-center justify-between py-2 border-b border-border-subtle">
          <span className="text-sm text-muted-foreground">Devise</span>
          <span className="font-medium tabular-nums">{portfolio.currency}</span>
        </div>
        {portfolio.opened_at && (
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Ouverture
            </span>
            <span className="text-sm tabular-nums">{formatDate(portfolio.opened_at)}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-4 border-t border-border">
        <Button
          onPress={onEdit}
          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors data-[pressed]:scale-[0.98] outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50"
        >
          <Pencil className="w-4 h-4" />
          Modifier
        </Button>
        <Button
          onPress={onDelete}
          aria-label="Supprimer le portfolio"
          className="inline-flex items-center justify-center px-3 py-2.5 text-sm text-negative bg-negative-muted rounded-lg hover:bg-negative/10 transition-colors data-[pressed]:scale-[0.98] outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
        <Button
          onPress={onClick}
          aria-label="Voir le portfolio"
          className="inline-flex items-center justify-center px-3 py-2.5 text-sm bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors data-[pressed]:scale-[0.98] outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}
