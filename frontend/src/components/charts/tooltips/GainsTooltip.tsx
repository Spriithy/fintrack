import { formatCurrency } from '@/lib/utils'

interface TreemapDataItem {
  name: string
  symbol: string
  size: number
  gain: number
  gainPercent: number
  fill: string
}

interface GainsTooltipProps {
  active?: boolean
  payload?: {
    payload: TreemapDataItem
  }[]
  currency: string
}

export function GainsTooltip({ active, payload, currency }: GainsTooltipProps) {
  if (!active || !payload?.length) return null

  const data = payload[0].payload
  const isPositive = data.gain >= 0

  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md">
      <div className="flex items-center gap-2">
        <span
          className="w-3 h-3 rounded"
          style={{ backgroundColor: data.fill }}
        />
        <p className="font-medium text-foreground text-sm">{data.symbol}</p>
      </div>
      <p className="text-xs text-muted-foreground mt-0.5">{data.name}</p>
      <div className="mt-2 space-y-1">
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">P&L: </span>
          <span className={isPositive ? 'text-positive' : 'text-negative'}>
            {isPositive ? '+' : ''}{formatCurrency(data.gain, currency)}
          </span>
        </p>
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">Variation: </span>
          <span className={isPositive ? 'text-positive' : 'text-negative'}>
            {isPositive ? '+' : ''}{data.gainPercent.toFixed(2)}%
          </span>
        </p>
      </div>
    </div>
  )
}
