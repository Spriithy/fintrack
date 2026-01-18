import { formatCurrency } from '@/lib/utils'
import type { PortfolioWeight } from '@/hooks/useDashboard'

interface PortfolioWeightsTooltipProps {
  active?: boolean
  payload?: {
    payload: PortfolioWeight & { fill: string }
  }[]
  currency: string
}

export function PortfolioWeightsTooltip({ active, payload, currency }: PortfolioWeightsTooltipProps) {
  if (!active || !payload?.length) return null

  const data = payload[0].payload
  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md min-w-[180px]">
      <p className="font-medium text-foreground text-sm">{data.name}</p>
      <p className="text-xs text-muted-foreground">{data.broker}</p>
      <div className="mt-2 space-y-1 text-sm">
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Valeur totale</span>
          <span className="text-foreground font-medium">
            {formatCurrency(data.value, currency)}
          </span>
        </div>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Poids</span>
          <span className="text-foreground font-medium">
            {data.percent.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between tabular-nums pt-1 border-t border-border mt-1">
          <span className="text-muted-foreground">Investi</span>
          <span className="text-foreground">
            {formatCurrency(data.investedValue, currency)}
          </span>
        </div>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Liquidités</span>
          <span className="text-foreground">
            {formatCurrency(data.cashValue, currency)}
          </span>
        </div>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Dividendes</span>
          <span className="text-positive">
            {formatCurrency(data.dividends, currency)}
          </span>
        </div>
      </div>
    </div>
  )
}
