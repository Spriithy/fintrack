'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  Cell,
} from 'recharts'
import { Wallet } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { ChartCard } from './ChartCard'
import type { PortfolioWeight } from '@/hooks/useDashboard'

const ACCOUNT_TYPE_COLORS: Record<string, string> = {
  PEA: '#22C55E',       // Green
  PEA_PME: '#10B981',   // Emerald
  CTO: '#6B7280',       // Gray
  AV: '#3B82F6',        // Blue
  'Livret A': '#F59E0B', // Amber
  PEE: '#8B5CF6',       // Purple
  PER: '#EC4899',       // Pink
}

interface PortfolioWeightsChartProps {
  weights: PortfolioWeight[]
  totalValue: number
  currency?: string
  isLoading?: boolean
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    payload: PortfolioWeight & { fill: string }
  }>
  currency: string
}

function CustomTooltip({ active, payload, currency }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null

  const data = payload[0].payload
  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md min-w-[180px]">
      <p className="font-medium text-foreground text-sm">{data.name}</p>
      <p className="text-xs text-muted-foreground">{data.broker}</p>
      <div className="mt-2 space-y-1 text-sm">
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Valeur totale</span>
          <span className="text-foreground font-medium">
            {formatCurrency(data.value, currency)}
          </span>
        </div>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Poids</span>
          <span className="text-foreground font-medium">
            {data.percent.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between tabular-nums pt-1 border-t border-border mt-1">
          <span className="text-muted-foreground">Investi</span>
          <span className="text-foreground">
            {formatCurrency(data.investedValue, currency)}
          </span>
        </div>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Liquidités</span>
          <span className="text-foreground">
            {formatCurrency(data.cashValue, currency)}
          </span>
        </div>
        <div className="flex justify-between tabular-nums">
          <span className="text-muted-foreground">Dividendes</span>
          <span className="text-positive">
            {formatCurrency(data.dividends, currency)}
          </span>
        </div>
      </div>
    </div>
  )
}

export function PortfolioWeightsChart({
  weights,
  totalValue,
  currency = 'EUR',
  isLoading = false,
}: PortfolioWeightsChartProps) {
  const chartData = weights.map((item) => ({
    ...item,
    fill: ACCOUNT_TYPE_COLORS[item.accountType] || '#6B7280',
    // Truncate long names for X axis
    shortName: item.name.length > 12 ? item.name.slice(0, 10) + '...' : item.name,
  }))

  if (isLoading) {
    return (
      <ChartCard title="Répartition par portefeuille" subtitle="Poids relatif de chaque compte">
        <div className="h-[280px] flex items-center justify-center">
          <div className="w-full h-32 bg-muted rounded animate-shimmer" />
        </div>
      </ChartCard>
    )
  }

  if (weights.length === 0) {
    return (
      <ChartCard title="Répartition par portefeuille" subtitle="Poids relatif de chaque compte">
        <div className="h-[280px] flex flex-col items-center justify-center text-center">
          <Wallet className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground font-medium">Aucun portefeuille</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Créez votre premier portefeuille pour commencer
          </p>
        </div>
      </ChartCard>
    )
  }

  return (
    <ChartCard
      title="Répartition par portefeuille"
      subtitle="Poids relatif de chaque compte"
      action={
        <span className="text-sm text-muted-foreground">
          {weights.length} portefeuille{weights.length > 1 ? 's' : ''}
        </span>
      }
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
        >
          <XAxis
            type="number"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-muted-foreground)', fontSize: 11 }}
            tickFormatter={(value) => `${value.toFixed(0)}%`}
            domain={[0, 100]}
          />
          <YAxis
            type="category"
            dataKey="shortName"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-foreground)', fontSize: 12 }}
            width={90}
          />
          <Tooltip content={<CustomTooltip currency={currency} />} cursor={{ fill: 'var(--color-muted)', opacity: 0.3 }} />
          <Bar dataKey="percent" radius={[0, 4, 4, 0]} maxBarSize={28}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
