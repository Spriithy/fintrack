import { useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarStack,
} from 'recharts'
import { Coins } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { DividendSummaryResponse, DividendPeriod, DividendSmoothing } from '@/types'
import type { DividendOptions } from '@/hooks/usePortfolioSummary'

// Color palette that matches the design system
const ASSET_COLORS = [
  '#3B82F6', // Blue
  '#22C55E', // Green
  '#8B5CF6', // Purple
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#6366F1', // Indigo
  '#EF4444', // Red
  '#D4AF37', // Gold
]

const PERIOD_OPTIONS: { value: DividendPeriod; label: string }[] = [
  { value: 'all_time', label: 'Historique' },
  { value: 'last_12_months', label: '12 mois' },
]

const SMOOTHING_OPTIONS: { value: DividendSmoothing; label: string }[] = [
  { value: 'none', label: 'Mensuel' },
  { value: 'ttm', label: 'TTM' },
]

interface DividendChartProps {
  data: DividendSummaryResponse
  currency: string
  options: DividendOptions
  onOptionsChange: (options: DividendOptions) => void
}

export function DividendChart({ data, currency, options, onOptionsChange }: DividendChartProps) {
  const [hiddenSeries, setHiddenSeries] = useState<Set<string>>(new Set())

  const toggleSeries = (dataKey: string) => {
    setHiddenSeries((prev) => {
      const next = new Set(prev)
      if (next.has(dataKey)) {
        next.delete(dataKey)
      } else {
        next.add(dataKey)
      }
      return next
    })
  }

  // Transform data for Recharts stacked bar chart
  const groups = new Set<string>()

  // Collect all unique group keys
  data.months.forEach((month) => {
    month.by_group.forEach((group) => groups.add(group.key))
  })

  const uniqueGroups = Array.from(groups).sort()

  // Determine if we need to show year in labels (for multi-year periods)
  const years = new Set(data.months.map((m) => m.month.split('-')[0]))
  const showYear = years.size > 1

  // Format month labels and create data points
  const chartData = data.months.map((month) => {
    const [year, monthNum] = month.month.split('-')
    const monthDate = new Date(Number(year), Number(monthNum) - 1)
    const monthLabel = showYear
      ? monthDate.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
      : monthDate.toLocaleDateString('fr-FR', { month: 'short' })

    const point: Record<string, string | number> = {
      month: monthLabel,
      total: Number(month.total),
    }

    // Add each group's amount
    month.by_group.forEach((group) => {
      point[group.key] = Number(group.amount)
    })

    // Fill in zeros for groups not present in this month
    uniqueGroups.forEach((key) => {
      if (!(key in point)) {
        point[key] = 0
      }
    })

    return point
  })

  const totalPeriod = Number(data.total_period)

  const renderToggle = <T extends string>(
    toggleOptions: { value: T; label: string }[],
    value: T,
    onChange: (value: T) => void
  ) => (
    <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-md">
      {toggleOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
            value === option.value
              ? 'bg-surface text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )

  const controls = (
    <div className="flex items-center gap-2">
      {renderToggle(PERIOD_OPTIONS, options.period, (v) => onOptionsChange({ ...options, period: v }))}
      {renderToggle(SMOOTHING_OPTIONS, options.smoothing, (v) => onOptionsChange({ ...options, smoothing: v }))}
    </div>
  )

  // Empty state
  if (totalPeriod === 0) {
    return (
      <div className="bg-surface border border-border rounded-xl p-6 h-full">
        <div className="flex items-center justify-end mb-6">
          {controls}
        </div>
        <div className="text-center py-12 border border-dashed border-border rounded-lg">
          <Coins className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-medium">Aucun dividende sur cette période</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Les dividendes apparaîtront ici une fois enregistrés
          </p>
        </div>
      </div>
    )
  }

  const totalLabel = options.smoothing === 'ttm' ? 'TTM' : 'Total'

  return (
    <div className="bg-surface border border-border rounded-xl p-6 h-full">
      <div className="flex items-center justify-between mb-6">
        {controls}
        <div className="text-right pl-4 border-l border-border">
          <span className="text-sm text-muted-foreground">{totalLabel}</span>
          <p className="text-lg font-semibold text-positive tabular-nums">
            {formatCurrency(totalPeriod, currency)}
          </p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border)"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }}
            tickFormatter={(value) => `${value}€`}
            width={60}
          />
          <Tooltip
            cursor={{ fill: 'var(--color-border)', opacity: 0.3 }}
            wrapperStyle={{ zIndex: 10 }}
            contentStyle={{
              backgroundColor: 'var(--color-surface-elevated)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              boxShadow: 'var(--shadow-md)',
            }}
            formatter={(value, name) => [formatCurrency(Number(value) || 0, currency), name]}
            labelStyle={{ color: 'var(--color-foreground)', fontWeight: 600, marginBottom: 4 }}
            itemStyle={{ color: 'var(--color-foreground)', padding: '2px 0' }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '16px' }}
            content={({ payload }) => (
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-4">
                {payload?.filter((entry): entry is typeof entry & { value: string } => entry.value != null).map((entry, index) => {
                  const value = entry.value
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => toggleSeries(value)}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                      style={{
                        opacity: hiddenSeries.has(value) ? 0.4 : 1,
                        textDecoration: hiddenSeries.has(value) ? 'line-through' : 'none',
                      }}
                    >
                      <span
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: ASSET_COLORS[index % ASSET_COLORS.length] }}
                      />
                      {value}
                    </button>
                  )
                })}
              </div>
            )}
          />
          <BarStack stackId="dividends" radius={[4, 4, 0, 0]}>
            {uniqueGroups.map((key, index) => (
              <Bar
                key={key}
                dataKey={key}
                fill={ASSET_COLORS[index % ASSET_COLORS.length]}
                hide={hiddenSeries.has(key)}
              />
            ))}
          </BarStack>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
