import { useMemo } from 'react'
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
import type { DividendSummaryResponse } from '@/types'

// Color palette that matches the design system
const ASSET_COLORS = [
  '#D4AF37', // Primary gold
  '#3B82F6', // Accent blue
  '#22C55E', // Positive green
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
  '#6366F1', // Indigo
  '#EF4444', // Red
]

interface DividendChartProps {
  data: DividendSummaryResponse
  currency: string
}

export function DividendChart({ data, currency }: DividendChartProps) {
  // Transform data for Recharts stacked bar chart
  const { chartData, uniqueAssets } = useMemo(() => {
    const assets = new Set<string>()

    // Collect all unique asset symbols
    data.months.forEach((month) => {
      month.by_asset.forEach((asset) => assets.add(asset.symbol))
    })

    const uniqueAssets = Array.from(assets)

    // Format month labels and create data points
    const chartData = data.months.map((month) => {
      const [year, monthNum] = month.month.split('-')
      const monthLabel = new Date(Number(year), Number(monthNum) - 1).toLocaleDateString(
        'fr-FR',
        { month: 'short' }
      )

      const point: Record<string, string | number> = {
        month: monthLabel,
        total: Number(month.total),
      }

      // Add each asset's amount
      month.by_asset.forEach((asset) => {
        point[asset.symbol] = Number(asset.amount)
      })

      // Fill in zeros for assets not present in this month
      uniqueAssets.forEach((symbol) => {
        if (!(symbol in point)) {
          point[symbol] = 0
        }
      })

      return point
    })

    return { chartData, uniqueAssets }
  }, [data])

  const totalYear = Number(data.total_year)

  // Empty state
  if (totalYear === 0) {
    return (
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-display text-xl text-foreground">Dividendes mensuels</h3>
          <span className="text-sm text-muted-foreground">{data.year}</span>
        </div>
        <div className="text-center py-12 border border-dashed border-border rounded-lg">
          <Coins className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-medium">Aucun dividende reçu cette année</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Les dividendes apparaîtront ici une fois enregistrés
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-border rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-display text-xl text-foreground">Dividendes mensuels</h3>
        <div className="text-right">
          <span className="text-sm text-muted-foreground">Total {data.year}</span>
          <p className="text-lg font-semibold text-positive tabular-nums">
            {formatCurrency(totalYear, currency)}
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
            contentStyle={{
              backgroundColor: 'var(--color-surface-elevated)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              boxShadow: 'var(--shadow-md)',
            }}
            formatter={(value) => [formatCurrency(Number(value) || 0, currency), '']}
            labelStyle={{ color: 'var(--color-foreground)', fontWeight: 600, marginBottom: 4 }}
            itemStyle={{ color: 'var(--color-foreground)', padding: '2px 0' }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '16px' }}
            iconType="rect"
            formatter={(value) => (
              <span style={{ color: 'var(--color-muted-foreground)', fontSize: 12 }}>
                {value}
              </span>
            )}
          />
          {uniqueAssets.map((symbol, index) => (
            <Bar
              key={symbol}
              dataKey={symbol}
              stackId="dividends"
              fill={ASSET_COLORS[index % ASSET_COLORS.length]}
              radius={index === uniqueAssets.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
