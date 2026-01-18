'use client'

import { Treemap, ResponsiveContainer, Tooltip } from 'recharts'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { ChartCard } from './ChartCard'
import { GainsTooltip } from './tooltips'
import { TreemapContent } from './treemap'
import type { PositionWithGain } from '@/hooks/useDashboard'

interface GainsTreemapProps {
  positions: PositionWithGain[]
  currency?: string
  isLoading?: boolean
}

// Color functions for gains/losses
function getGainColor(gainPercent: number): string {
  if (gainPercent >= 10) return '#16A34A' // Strong green
  if (gainPercent >= 5) return '#22C55E' // Green
  if (gainPercent > 0) return '#4ADE80' // Light green
  if (gainPercent === 0) return '#6B7280' // Gray
  if (gainPercent > -5) return '#F87171' // Light red
  if (gainPercent > -10) return '#EF4444' // Red
  return '#DC2626' // Strong red
}

export function GainsTreemap({
  positions,
  currency = 'EUR',
  isLoading = false,
}: GainsTreemapProps) {
  const treemapData = positions.length === 0 ? [] : positions
    .filter((pos) => pos.value > 0)
    .map((pos) => ({
      name: pos.name,
      symbol: pos.symbol,
      size: Math.abs(pos.value),
      gain: pos.gain,
      gainPercent: pos.gainPercent,
      fill: getGainColor(pos.gainPercent),
    }))

  const totalGain = positions.reduce((sum, pos) => sum + pos.gain, 0)

  if (isLoading) {
    return (
      <ChartCard title="Performances" subtitle="Plus-values et moins-values">
        <div className="h-[300px] grid grid-cols-3 grid-rows-2 gap-2 p-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-muted rounded animate-shimmer" />
          ))}
        </div>
      </ChartCard>
    )
  }

  if (treemapData.length === 0) {
    return (
      <ChartCard title="Performances" subtitle="Plus-values et moins-values">
        <div className="h-[300px] flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-2 text-muted-foreground/30 mb-3">
            <TrendingUp className="w-8 h-8" />
            <TrendingDown className="w-8 h-8" />
          </div>
          <p className="text-muted-foreground font-medium">Aucune position</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Les performances apparaîtront une fois des positions ouvertes
          </p>
        </div>
      </ChartCard>
    )
  }

  const isPositiveTotal = totalGain >= 0

  return (
    <ChartCard
      title="Performances"
      subtitle="Plus-values et moins-values par position"
      action={
        <span className={`text-lg font-semibold tabular-nums ${isPositiveTotal ? 'text-positive' : 'text-negative'}`}>
          {isPositiveTotal ? '+' : ''}{formatCurrency(totalGain, currency)}
        </span>
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        <Treemap
          data={treemapData}
          dataKey="size"
          aspectRatio={4 / 3}
          stroke="var(--color-background)"
          content={<TreemapContent x={0} y={0} width={0} height={0} name="" symbol="" gainPercent={0} fill="" />}
        >
          <Tooltip content={<GainsTooltip currency={currency} />} />
        </Treemap>
      </ResponsiveContainer>
    </ChartCard>
  )
}
