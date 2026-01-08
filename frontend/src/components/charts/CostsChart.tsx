import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { Receipt } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { CostsSummaryResponse, CostsPeriod } from '@/types'

const COSTS_COLORS = {
  fees: '#F97316',   // Orange
  taxes: '#EF4444',  // Red
}

const PERIOD_OPTIONS: { value: CostsPeriod; label: string }[] = [
  { value: 'all_time', label: 'Historique' },
  { value: 'ttm', label: '12 mois' },
]

interface CostsChartProps {
  data: CostsSummaryResponse | undefined
  isLoading?: boolean
  period: CostsPeriod
  onPeriodChange: (period: CostsPeriod) => void
}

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

function CustomTooltip({ active, payload, currency }: { active?: boolean; payload?: TooltipPayload[]; currency: string }) {
  if (!active || !payload || !payload.length) return null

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

export function CostsChart({ data, isLoading, period, onPeriodChange }: CostsChartProps) {
  const totalFees = data ? Number(data.total_fees) : 0
  const totalTaxes = data ? Number(data.total_taxes) : 0
  const totalCosts = data ? Number(data.total_costs) : 0
  const currency = 'EUR' // Will come from data context

  const costsData = [
    { name: 'Frais', value: totalFees, color: COSTS_COLORS.fees, percent: totalCosts > 0 ? (totalFees / totalCosts) * 100 : 0 },
    { name: 'Taxes', value: totalTaxes, color: COSTS_COLORS.taxes, percent: totalCosts > 0 ? (totalTaxes / totalCosts) * 100 : 0 },
  ].filter(d => d.value > 0)

  const controls = (
    <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-md">
      {PERIOD_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onPeriodChange(option.value)}
          className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
            period === option.value
              ? 'bg-surface text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-surface border border-border rounded-xl p-6 h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-32 h-32 rounded-full bg-muted animate-pulse" />
        </div>
      </div>
    )
  }

  // Empty state
  if (totalCosts === 0) {
    return (
      <div className="bg-surface border border-border rounded-xl p-6 h-full flex flex-col">
        <div className="flex items-center justify-end mb-4">
          {controls}
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <Receipt className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">Aucun coût</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            sur cette période
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-border rounded-xl p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        {controls}
        <div className="text-right">
          <p className="text-lg font-semibold text-negative tabular-nums">
            {formatCurrency(totalCosts, currency)}
          </p>
        </div>
      </div>

      {/* 1:1 Doughnut Chart */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-[180px] aspect-square">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={costsData}
                cx="50%"
                cy="50%"
                innerRadius="55%"
                outerRadius="90%"
                paddingAngle={3}
                dataKey="value"
              >
                {costsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="var(--color-surface)" strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip currency={currency} />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Legend below */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COSTS_COLORS.fees }} />
            <span className="text-sm text-muted-foreground">Frais</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground tabular-nums">
              {formatCurrency(totalFees, currency)}
            </span>
            <span className="text-xs text-muted-foreground w-10 text-right">
              {totalCosts > 0 ? `${((totalFees / totalCosts) * 100).toFixed(0)}%` : '0%'}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COSTS_COLORS.taxes }} />
            <span className="text-sm text-muted-foreground">Taxes</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground tabular-nums">
              {formatCurrency(totalTaxes, currency)}
            </span>
            <span className="text-xs text-muted-foreground w-10 text-right">
              {totalCosts > 0 ? `${((totalTaxes / totalCosts) * 100).toFixed(0)}%` : '0%'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
