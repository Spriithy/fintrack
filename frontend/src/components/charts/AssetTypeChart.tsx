'use client'

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'
import { Layers } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { ChartCard } from './ChartCard'
import type { AssetTypeAllocation } from '@/hooks/useDashboard'

const ASSET_TYPE_COLORS: Record<string, string> = {
  ETF: '#3B82F6',     // Blue
  STOCK: '#22C55E',   // Green
  BOND: '#F59E0B',    // Amber
  FUND: '#8B5CF6',    // Purple
  OPTION: '#EC4899',  // Pink
  CRYPTO: '#F97316',  // Orange
  OTHER: '#6B7280',   // Gray
}

interface AssetTypeChartProps {
  allocations: AssetTypeAllocation[]
  totalValue: number
  currency?: string
  isLoading?: boolean
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    payload: AssetTypeAllocation & { fill: string }
  }>
  currency: string
}

function CustomTooltip({ active, payload, currency }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null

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

export function AssetTypeChart({
  allocations,
  totalValue,
  currency = 'EUR',
  isLoading = false,
}: AssetTypeChartProps) {
  const chartData = allocations.map((item) => ({
    ...item,
    fill: ASSET_TYPE_COLORS[item.assetType] || ASSET_TYPE_COLORS.OTHER,
  }))

  if (isLoading) {
    return (
      <ChartCard title="Types d'actifs" subtitle="Répartition ETF / Actions / Autres">
        <div className="h-[280px] flex items-center justify-center">
          <div className="w-40 h-40 rounded-full bg-muted animate-shimmer" />
        </div>
      </ChartCard>
    )
  }

  if (allocations.length === 0) {
    return (
      <ChartCard title="Types d'actifs" subtitle="Répartition ETF / Actions / Autres">
        <div className="h-[280px] flex flex-col items-center justify-center text-center">
          <Layers className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">Aucune position</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Les types d'actifs apparaîtront une fois des positions ouvertes
          </p>
        </div>
      </ChartCard>
    )
  }

  return (
    <ChartCard
      title="Types d'actifs"
      subtitle="Répartition ETF / Actions / Autres"
      action={
        <span className="text-lg font-semibold text-primary tabular-nums">
          {formatCurrency(totalValue, currency)}
        </span>
      }
    >
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
            nameKey="label"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} stroke="var(--color-background)" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip currency={currency} />} />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            iconType="circle"
            iconSize={8}
            formatter={(value, entry) => {
              const item = chartData.find((d) => d.label === value)
              return (
                <span className="text-xs text-muted-foreground">
                  {value} <span className="text-foreground font-medium">{item?.percent.toFixed(0)}%</span>
                </span>
              )
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
