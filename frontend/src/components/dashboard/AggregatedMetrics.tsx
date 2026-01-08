import { Wallet, Banknote, TrendingUp, Coins, Sparkles } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

interface AggregatedMetricsProps {
  totalNetWorth: number
  totalCash: number
  totalInvested: number
  totalDividends: number
  ytdDividends: number
  currency?: string
  isLoading?: boolean
}

type MetricVariant = 'primary' | 'cash' | 'invested' | 'dividend' | 'ytd'

interface MetricCardProps {
  icon: React.ReactNode
  label: string
  value: string
  badge?: string
  variant: MetricVariant
  isLoading?: boolean
  highlighted?: boolean
}

const variantStyles: Record<MetricVariant, { iconBg: string; iconColor: string; valueColor: string }> = {
  primary: {
    iconBg: 'bg-primary/10',
    iconColor: 'text-primary',
    valueColor: 'text-foreground',
  },
  cash: {
    iconBg: 'bg-accent/10',
    iconColor: 'text-accent',
    valueColor: 'text-foreground',
  },
  invested: {
    iconBg: 'bg-blue-500/10',
    iconColor: 'text-blue-500',
    valueColor: 'text-foreground',
  },
  dividend: {
    iconBg: 'bg-positive/10',
    iconColor: 'text-positive',
    valueColor: 'text-positive',
  },
  ytd: {
    iconBg: 'bg-amber-500/10',
    iconColor: 'text-amber-500',
    valueColor: 'text-amber-600 dark:text-amber-400',
  },
}

function MetricCard({ icon, label, value, badge, variant, isLoading, highlighted }: MetricCardProps) {
  const styles = variantStyles[variant]

  if (isLoading) {
    return (
      <div className="bg-surface border border-border rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-muted animate-shimmer" />
          <div className="flex-1 min-w-0">
            <div className="h-3 w-16 bg-muted rounded animate-shimmer mb-2" />
            <div className="h-6 w-24 bg-muted rounded animate-shimmer" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`
        relative overflow-hidden rounded-xl p-4 transition-all duration-200
        ${highlighted
          ? 'bg-gradient-to-br from-primary/5 via-surface to-surface border-2 border-primary/20 shadow-sm'
          : 'bg-surface border border-border hover:border-border-hover'
        }
      `}
    >
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg ${styles.iconBg} flex items-center justify-center flex-shrink-0`}>
          <span className={styles.iconColor}>{icon}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium truncate">{label}</span>
            {badge && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                {badge}
              </span>
            )}
          </div>
          <p className={`font-display text-xl tabular-nums truncate ${styles.valueColor}`}>
            {value}
          </p>
        </div>
      </div>
      {highlighted && (
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-primary/5 to-transparent rounded-bl-full pointer-events-none" />
      )}
    </div>
  )
}

export function AggregatedMetrics({
  totalNetWorth,
  totalCash,
  totalInvested,
  totalDividends,
  ytdDividends,
  currency = 'EUR',
  isLoading = false,
}: AggregatedMetricsProps) {
  const cashPercent = totalNetWorth > 0 ? ((totalCash / totalNetWorth) * 100).toFixed(0) : '0'
  const investedPercent = totalNetWorth > 0 ? ((totalInvested / totalNetWorth) * 100).toFixed(0) : '0'

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      <MetricCard
        icon={<Wallet className="w-5 h-5" />}
        label="Patrimoine total"
        value={formatCurrency(totalNetWorth, currency)}
        variant="primary"
        isLoading={isLoading}
        highlighted
      />
      <MetricCard
        icon={<Banknote className="w-5 h-5" />}
        label="Liquidités"
        value={formatCurrency(totalCash, currency)}
        badge={`${cashPercent}%`}
        variant="cash"
        isLoading={isLoading}
      />
      <MetricCard
        icon={<TrendingUp className="w-5 h-5" />}
        label="Investis"
        value={formatCurrency(totalInvested, currency)}
        badge={`${investedPercent}%`}
        variant="invested"
        isLoading={isLoading}
      />
      <MetricCard
        icon={<Coins className="w-5 h-5" />}
        label="Dividendes cumulés"
        value={formatCurrency(totalDividends, currency)}
        variant="dividend"
        isLoading={isLoading}
      />
      <MetricCard
        icon={<Sparkles className="w-5 h-5" />}
        label={`Dividendes ${new Date().getFullYear()}`}
        value={formatCurrency(ytdDividends, currency)}
        variant="ytd"
        isLoading={isLoading}
      />
    </div>
  )
}
