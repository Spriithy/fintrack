import { useMemo } from 'react'
import { Treemap, ResponsiveContainer, Tooltip } from 'recharts'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { ChartCard } from './ChartCard'
import type { PositionWithGain } from '@/hooks/useDashboard'

interface GainsTreemapProps {
  positions: PositionWithGain[]
  currency?: string
  isLoading?: boolean
}

interface TreemapDataItem {
  name: string
  symbol: string
  size: number
  gain: number
  gainPercent: number
  fill: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    payload: TreemapDataItem
  }>
  currency: string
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

function CustomTooltip({ active, payload, currency }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null

  const data = payload[0].payload
  const isPositive = data.gain >= 0

  return (
    <div className="bg-surface-elevated border border-border rounded-lg p-3 shadow-md">
      <div className="flex items-center gap-2">
        <span
          className="w-3 h-3 rounded"
          style={{ backgroundColor: data.fill }}
        />
        <p className="font-medium text-foreground text-sm">{data.symbol}</p>
      </div>
      <p className="text-xs text-muted-foreground mt-0.5">{data.name}</p>
      <div className="mt-2 space-y-1">
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">P&L: </span>
          <span className={isPositive ? 'text-positive' : 'text-negative'}>
            {isPositive ? '+' : ''}{formatCurrency(data.gain, currency)}
          </span>
        </p>
        <p className="text-sm tabular-nums">
          <span className="text-muted-foreground">Variation: </span>
          <span className={isPositive ? 'text-positive' : 'text-negative'}>
            {isPositive ? '+' : ''}{data.gainPercent.toFixed(2)}%
          </span>
        </p>
      </div>
    </div>
  )
}

interface CustomContentProps {
  x: number
  y: number
  width: number
  height: number
  name: string
  symbol: string
  gainPercent: number
  fill: string
}

function CustomContent({ x, y, width, height, symbol, gainPercent, fill }: CustomContentProps) {
  const isSmall = width < 60 || height < 40
  const isVerySmall = width < 40 || height < 30

  if (isVerySmall) {
    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={fill}
          stroke="var(--color-background)"
          strokeWidth={2}
          rx={4}
        />
      </g>
    )
  }

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        stroke="var(--color-background)"
        strokeWidth={2}
        rx={4}
      />
      <text
        x={x + width / 2}
        y={y + height / 2 - (isSmall ? 0 : 8)}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="white"
        fontSize={isSmall ? 10 : 12}
        fontWeight={600}
      >
        {symbol}
      </text>
      {!isSmall && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 10}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="rgba(255,255,255,0.8)"
          fontSize={10}
        >
          {gainPercent >= 0 ? '+' : ''}{gainPercent.toFixed(1)}%
        </text>
      )}
    </g>
  )
}

export function GainsTreemap({
  positions,
  currency = 'EUR',
  isLoading = false,
}: GainsTreemapProps) {
  const treemapData = useMemo(() => {
    if (!positions.length) return []

    return positions
      .filter((pos) => pos.value > 0)
      .map((pos) => ({
        name: pos.name,
        symbol: pos.symbol,
        size: Math.abs(pos.value),
        gain: pos.gain,
        gainPercent: pos.gainPercent,
        fill: getGainColor(pos.gainPercent),
      }))
  }, [positions])

  const totalGain = useMemo(() => {
    return positions.reduce((sum, pos) => sum + pos.gain, 0)
  }, [positions])

  if (isLoading) {
    return (
      <ChartCard title="Performances" subtitle="Plus-values et moins-values">
        <div className="h-[300px] grid grid-cols-3 grid-rows-2 gap-2 p-4">
          {[...Array(6)].map((_, i) => (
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
          content={<CustomContent x={0} y={0} width={0} height={0} name="" symbol="" gainPercent={0} fill="" />}
        >
          <Tooltip content={<CustomTooltip currency={currency} />} />
        </Treemap>
      </ResponsiveContainer>
    </ChartCard>
  )
}
