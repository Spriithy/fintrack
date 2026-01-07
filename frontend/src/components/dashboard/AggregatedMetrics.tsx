import { Wallet, PiggyBank, TrendingUp, Coins, CalendarDays } from 'lucide-react'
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

interface MetricCardProps {
  icon: React.ReactNode
  label: string
  value: string
  subValue?: string
  colorClass?: string
  isLoading?: boolean
}

function MetricCard({ icon, label, value, subValue, colorClass = 'text-foreground', isLoading }: MetricCardProps) {
  if (isLoading) {
    return (
      <div className="bg-surface border border-border rounded-xl p-4">
        <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider mb-2">
          {icon}
          <div className="h-3 w-20 bg-muted rounded animate-shimmer" />
        </div>
        <div className="h-8 w-32 bg-muted rounded animate-shimmer" />
      </div>
    )
  }

  return (
    <div className="bg-surface border border-border rounded-xl p-4 hover:border-primary/30 transition-colors">
      <div className="flex items-center gap-2 text-muted-foreground text-[11px] uppercase tracking-wider mb-2">
        {icon}
        {label}
      </div>
      <p className={`font-display text-2xl tabular-nums ${colorClass}`}>
        {value}
      </p>
      {subValue && (
        <p className="mt-1 text-xs text-muted-foreground">
          {subValue}
        </p>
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
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      <MetricCard
        icon={<Wallet className="w-4 h-4" />}
        label="Patrimoine total"
        value={formatCurrency(totalNetWorth, currency)}
        colorClass="text-primary"
        isLoading={isLoading}
      />
      <MetricCard
        icon={<PiggyBank className="w-4 h-4" />}
        label="Liquidités"
        value={formatCurrency(totalCash, currency)}
        subValue={`${cashPercent}% du total`}
        colorClass="text-accent"
        isLoading={isLoading}
      />
      <MetricCard
        icon={<TrendingUp className="w-4 h-4" />}
        label="Investis"
        value={formatCurrency(totalInvested, currency)}
        subValue={`${investedPercent}% du total`}
        colorClass="text-foreground"
        isLoading={isLoading}
      />
      <MetricCard
        icon={<Coins className="w-4 h-4" />}
        label="Dividendes cumulés"
        value={formatCurrency(totalDividends, currency)}
        colorClass="text-positive"
        isLoading={isLoading}
      />
      <MetricCard
        icon={<CalendarDays className="w-4 h-4" />}
        label={`Dividendes ${new Date().getFullYear()}`}
        value={formatCurrency(ytdDividends, currency)}
        colorClass="text-positive"
        isLoading={isLoading}
      />
    </div>
  )
}
