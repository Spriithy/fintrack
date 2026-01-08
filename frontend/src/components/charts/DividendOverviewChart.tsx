'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Coins } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { ChartCard } from './ChartCard'
import type { MonthlyDividendByPortfolio } from '@/hooks/useDashboard'

const PORTFOLIO_COLORS = [
  '#3B82F6', // Blue
  '#22C55E', // Green
  '#8B5CF6', // Purple
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#6366F1', // Indigo
]

interface DividendOverviewChartProps {
  monthlyDividends: MonthlyDividendByPortfolio[]
  ytdDividends: number
  totalDividends: number
  currency?: string
  isLoading?: boolean
}

interface ChartDataPoint {
  month: string
  monthLabel: string
  total: number
  [key: string]: string | number
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    dataKey: string
    value: number
    fill: string
    name: string
  }>
  label?: string
  currency: string
}

function CustomTooltip({ active, payload, label, currency }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null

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

export function DividendOverviewChart({
  monthlyDividends,
  ytdDividends,
  totalDividends,
  currency = 'EUR',
  isLoading = false,
}: DividendOverviewChartProps) {
  // Get unique portfolio names across all months
  const portfolioNames = new Set<string>()
  monthlyDividends.forEach((month) => {
    Object.keys(month.byPortfolio).forEach((name) => portfolioNames.add(name))
  })
  const portfolios = Array.from(portfolioNames)

  // Determine if showing multiple years
  const years = new Set(monthlyDividends.map((m) => m.month.split('-')[0]))
  const showYear = years.size > 1

  // Transform data for Recharts
  const chartData: ChartDataPoint[] = monthlyDividends.map((month) => {
    const [year, monthNum] = month.month.split('-')
    const monthDate = new Date(Number(year), Number(monthNum) - 1)
    const monthLabel = showYear
      ? monthDate.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
      : monthDate.toLocaleDateString('fr-FR', { month: 'short' })

    const point: ChartDataPoint = {
      month: month.month,
      monthLabel,
      total: month.total,
    }

    // Add each portfolio's contribution
    portfolios.forEach((name) => {
      point[name] = month.byPortfolio[name] || 0
    })

    return point
  })

  if (isLoading) {
    return (
      <ChartCard title="Dividendes mensuels" subtitle="Évolution par portefeuille">
        <div className="h-[300px] flex items-center justify-center">
          <div className="w-full h-48 bg-muted rounded animate-shimmer" />
        </div>
      </ChartCard>
    )
  }

  if (monthlyDividends.length === 0 || totalDividends === 0) {
    return (
      <ChartCard title="Dividendes mensuels" subtitle="Évolution par portefeuille">
        <div className="h-[300px] flex flex-col items-center justify-center text-center">
          <Coins className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">Aucun dividende</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Les dividendes apparaîtront ici une fois perçus
          </p>
        </div>
      </ChartCard>
    )
  }

  return (
    <ChartCard
      title="Dividendes mensuels"
      subtitle="Évolution par portefeuille"
      action={
        <div className="flex items-center gap-4 text-right">
          <div>
            <span className="text-xs text-muted-foreground block">Année</span>
            <span className="text-sm font-semibold text-positive tabular-nums">
              {formatCurrency(ytdDividends, currency)}
            </span>
          </div>
          <div className="border-l border-border pl-4">
            <span className="text-xs text-muted-foreground block">Total</span>
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {formatCurrency(totalDividends, currency)}
            </span>
          </div>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            vertical={false}
          />
          <XAxis
            dataKey="monthLabel"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-muted-foreground)', fontSize: 11 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-muted-foreground)', fontSize: 11 }}
            tickFormatter={(value) => `${value}€`}
            width={50}
          />
          <Tooltip
            content={<CustomTooltip currency={currency} />}
            cursor={{ fill: 'var(--color-border)', opacity: 0.3 }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '12px' }}
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span className="text-xs text-muted-foreground">{value}</span>
            )}
          />
          {portfolios.map((name, index) => (
            <Bar
              key={name}
              dataKey={name}
              stackId="dividends"
              fill={PORTFOLIO_COLORS[index % PORTFOLIO_COLORS.length]}
              radius={index === portfolios.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
