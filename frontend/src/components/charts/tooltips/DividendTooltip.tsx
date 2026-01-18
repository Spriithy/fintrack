import { formatCurrency } from '@/lib/utils'

interface DividendTooltipProps {
  active?: boolean
  payload?: {
    dataKey: string
    value: number
    fill: string
    name: string
  }[]
  label?: string
  currency: string
}

export function DividendTooltip({ active, payload, label, currency }: DividendTooltipProps) {
  if (!active || !payload?.length) return null

  const total = payload.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0)

  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md min-w-[160px]">
      <p className="font-medium text-foreground text-sm mb-2">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: entry.fill }} />
              <span className="text-muted-foreground text-xs">{entry.name}</span>
            </div>
            <span className="text-foreground tabular-nums">
              {formatCurrency(entry.value, currency)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 text-sm pt-1 mt-1 border-t border-border">
          <span className="text-muted-foreground font-medium">Total</span>
          <span className="text-positive font-semibold tabular-nums">
            {formatCurrency(total, currency)}
          </span>
        </div>
      </div>
    </div>
  )
}
