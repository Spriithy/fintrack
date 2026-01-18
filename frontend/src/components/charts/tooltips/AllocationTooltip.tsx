import { formatCurrency } from '@/lib/utils'
import type { AllocationItem } from '@/hooks/useDashboard'

interface AllocationTooltipProps {
  active?: boolean
  payload?: {
    payload: AllocationItem & { fill: string }
  }[]
  currency: string
}

export function AllocationTooltip({ active, payload, currency }: AllocationTooltipProps) {
  if (!active || !payload?.length) return null

  const data = payload[0].payload
  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md">
      <p className="font-medium text-foreground text-sm">{data.name}</p>
      <p className="text-xs text-muted-foreground">{data.symbol}</p>
      <div className="mt-2 space-y-1">
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">Valeur: </span>
          <span className="text-foreground font-medium">
            {formatCurrency(data.value, currency)}
          </span>
        </p>
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">Part: </span>
          <span className="text-foreground font-medium">
            {data.percent.toFixed(1)}%
          </span>
        </p>
      </div>
    </div>
  )
}
