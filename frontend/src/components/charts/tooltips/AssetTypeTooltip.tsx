import { formatCurrency } from '@/lib/utils'
import type { AssetTypeAllocation } from '@/hooks/useDashboard'

interface AssetTypeTooltipProps {
  active?: boolean
  payload?: {
    payload: AssetTypeAllocation & { fill: string }
  }[]
  currency: string
}

export function AssetTypeTooltip({ active, payload, currency }: AssetTypeTooltipProps) {
  if (!active || !payload?.length) return null

  const data = payload[0].payload
  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md">
      <p className="font-medium text-foreground text-sm">{data.label}</p>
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
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">Positions: </span>
          <span className="text-foreground font-medium">
            {data.count}
          </span>
        </p>
      </div>
    </div>
  )
}
