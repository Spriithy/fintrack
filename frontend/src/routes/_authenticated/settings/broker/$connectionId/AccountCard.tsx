import { PORTFOLIO_TYPES } from '@/types'
import type { BrokerAccount, PortfolioType } from '@/types'

export interface AccountSelection {
  account_key: string
  account_id: string
  name: string
  account_type: PortfolioType
  currency: string
  selected: boolean
}

interface AccountCardProps {
  account: BrokerAccount
  selection: AccountSelection
  onToggle: () => void
  onUpdateName: (name: string) => void
  onUpdateType: (type: string) => void
}

export function AccountCard({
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
