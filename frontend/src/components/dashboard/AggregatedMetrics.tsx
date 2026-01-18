import { Wallet, Banknote, TrendingUp, Coins, Sparkles } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { MetricCard } from './MetricCard'

interface AggregatedMetricsProps {
  totalNetWorth: number
  totalCash: number
  totalInvested: number
  totalDividends: number
  ytdDividends: number
  currency?: string
  isLoading?: boolean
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
