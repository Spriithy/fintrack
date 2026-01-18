import { formatCurrency } from '@/lib/utils'

interface TooltipPayload {
  name: string
  value: number
  payload: {
    name: string
    value: number
    color: string
    percent: number
  }
}

interface CostsTooltipProps {
  active?: boolean
  payload?: TooltipPayload[]
  currency: string
}

export function CostsTooltip({ active, payload, currency }: CostsTooltipProps) {
  if (!active || !payload?.length) return null

  const data = payload[0].payload
  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md">
      <p className="font-medium text-foreground text-sm">{data.name}</p>
      <div className="mt-1 space-y-0.5">
        <p className="text-sm tabular-nums">
          <span className="text-foreground font-medium">
            {formatCurrency(data.value, currency)}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {data.percent.toFixed(1)}% du total
        </p>
      </div>
    </div>
  )
}
