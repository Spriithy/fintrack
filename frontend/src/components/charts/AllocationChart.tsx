import { useMemo } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts'
import { PieChartIcon } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { ChartCard } from './ChartCard'
import type { AllocationItem } from '@/hooks/useDashboard'

// Color palette for allocations
const ALLOCATION_COLORS = [
  '#3B82F6', // Cash - Blue
  '#D4AF37', // Gold
  '#22C55E', // Green
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#6366F1', // Indigo
  '#EF4444', // Red
  '#06B6D4', // Cyan
  '#84CC16', // Lime
]

interface AllocationChartProps {
  allocations: AllocationItem[]
  totalValue: number
  currency?: string
  isLoading?: boolean
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    payload: AllocationItem & { fill: string }
  }>
  currency: string
}

function CustomTooltip({ active, payload, currency }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null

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

export function AllocationChart({
  allocations,
  totalValue,
  currency = 'EUR',
  isLoading = false,
}: AllocationChartProps) {
  const chartData = useMemo(() => {
    return allocations.map((item, index) => ({
      ...item,
      fill: item.type === 'cash' ? ALLOCATION_COLORS[0] : ALLOCATION_COLORS[(index % (ALLOCATION_COLORS.length - 1)) + 1],
    }))
  }, [allocations])

  if (isLoading) {
    return (
      <ChartCard title="Allocation" subtitle="Répartition de votre patrimoine">
        <div className="h-[300px] flex items-center justify-center">
          <div className="w-48 h-48 rounded-full bg-muted animate-shimmer" />
        </div>
      </ChartCard>
    )
  }

  if (allocations.length === 0) {
    return (
      <ChartCard title="Allocation" subtitle="Répartition de votre patrimoine">
        <div className="h-[300px] flex flex-col items-center justify-center text-center">
          <PieChartIcon className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">Aucune donnée</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Les allocations apparaîtront une fois des opérations enregistrées
          </p>
        </div>
      </ChartCard>
    )
  }

  return (
    <ChartCard
      title="Allocation"
      subtitle="Répartition de votre patrimoine"
      action={
        <span className="text-lg font-semibold text-primary tabular-nums">
          {formatCurrency(totalValue, currency)}
        </span>
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            nameKey="symbol"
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
            formatter={(value) => {
              const item = chartData.find((d) => d.symbol === value)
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
