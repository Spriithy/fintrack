interface TreemapContentProps {
  x: number
  y: number
  width: number
  height: number
  name: string
  symbol: string
  gainPercent: number
  fill: string
}

export function TreemapContent({ x, y, width, height, symbol, gainPercent, fill }: TreemapContentProps) {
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
