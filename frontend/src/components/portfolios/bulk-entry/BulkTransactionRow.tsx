import { Button, TooltipTrigger, Tooltip, OverlayArrow } from 'react-aria-components'
import { Trash2, Copy, CheckCircle2 } from 'lucide-react'
import { TRANSACTION_TYPES, ASSET_TYPES } from '@/types'
import type { RowData } from './types'
import { TRANSACTION_TYPES_WITH_ASSET, TRANSACTION_TYPES_WITH_QTY_PRICE } from './types'

interface BulkTransactionRowProps {
  row: RowData
  index: number
  canDelete: boolean
  onUpdate: (id: string, field: keyof RowData, value: string) => void
  onDuplicate: (id: string) => void
  onRemove: (id: string) => void
}

export function BulkTransactionRow({
  row,
  index,
  canDelete,
  onUpdate,
  onDuplicate,
  onRemove,
}: BulkTransactionRowProps) {
  const isAssetRow = TRANSACTION_TYPES_WITH_ASSET.includes(row.type)
  const isQtyPriceRow = TRANSACTION_TYPES_WITH_QTY_PRICE.includes(row.type)

  return (
    <tr className={`group transition-colors hover:bg-muted/30 ${row.isValid ? 'bg-positive-muted/10' : ''}`}>
      <td className="px-3 py-1">
        <span className="text-xs text-muted-foreground tabular-nums">{index + 1}</span>
      </td>
      <td className="px-1 py-1">
        <select
          value={row.type}
          onChange={(e) => onUpdate(row.id, 'type', e.target.value)}
          className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors cursor-pointer"
        >
          {TRANSACTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </td>
      <td className="px-1 py-1">
        <input
          type="date"
          value={row.execution_date}
          onChange={(e) => onUpdate(row.id, 'execution_date', e.target.value)}
          className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors"
        />
      </td>
      <td className="px-1 py-1">
        {isAssetRow ? (
          <input
            type="text"
            value={row.asset_symbol}
            onChange={(e) => onUpdate(row.id, 'asset_symbol', e.target.value.toUpperCase())}
            placeholder="AAPL"
            className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 uppercase transition-colors placeholder:text-muted-foreground/40"
          />
        ) : (
          <span className="block px-2 py-1.5 text-muted-foreground/30 text-sm">—</span>
        )}
      </td>
      <td className="px-1 py-1">
        {isAssetRow ? (
          <select
            value={row.asset_type}
            onChange={(e) => onUpdate(row.id, 'asset_type', e.target.value)}
            className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors cursor-pointer"
          >
            {ASSET_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        ) : (
          <span className="block px-2 py-1.5 text-muted-foreground/30 text-sm">—</span>
        )}
      </td>
      <td className="px-1 py-1">
        {isQtyPriceRow ? (
          <input
            type="number"
            step="any"
            value={row.quantity}
            onChange={(e) => onUpdate(row.id, 'quantity', e.target.value)}
            placeholder="0"
            className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors placeholder:text-muted-foreground/40"
          />
        ) : (
          <span className="block px-2 py-1.5 text-muted-foreground/30 text-sm">—</span>
        )}
      </td>
      <td className="px-1 py-1">
        {isQtyPriceRow ? (
          <input
            type="number"
            step="any"
            value={row.price}
            onChange={(e) => onUpdate(row.id, 'price', e.target.value)}
            placeholder="0.00"
            className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors placeholder:text-muted-foreground/40"
          />
        ) : (
          <span className="block px-2 py-1.5 text-muted-foreground/30 text-sm">—</span>
        )}
      </td>
      <td className="px-1 py-1">
        <input
          type="number"
          step="any"
          value={row.amount}
          onChange={(e) => onUpdate(row.id, 'amount', e.target.value)}
          placeholder="0.00"
          readOnly={isQtyPriceRow}
          className={`w-full px-2 py-1.5 text-sm rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums font-medium transition-colors placeholder:text-muted-foreground/40 ${isQtyPriceRow ? 'bg-primary-muted/30 text-primary cursor-default' : 'bg-transparent hover:bg-muted/50 focus:bg-muted'}`}
        />
      </td>
      <td className="px-1 py-1">
        <input
          type="text"
          value={row.currency}
          onChange={(e) => onUpdate(row.id, 'currency', e.target.value.toUpperCase())}
          className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 uppercase transition-colors"
        />
      </td>
      <td className="px-1 py-1">
        <input
          type="number"
          step="any"
          value={row.fees}
          onChange={(e) => onUpdate(row.id, 'fees', e.target.value)}
          placeholder="0"
          className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors placeholder:text-muted-foreground/40"
        />
      </td>
      <td className="px-1 py-1">
        <input
          type="number"
          step="any"
          value={row.taxes}
          onChange={(e) => onUpdate(row.id, 'taxes', e.target.value)}
          placeholder="0"
          className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors placeholder:text-muted-foreground/40"
        />
      </td>
      <td className="px-1 py-1">
        <input
          type="text"
          value={row.notes}
          onChange={(e) => onUpdate(row.id, 'notes', e.target.value)}
          placeholder="—"
          className="w-full px-2 py-1.5 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded border-0 focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors placeholder:text-muted-foreground/30"
        />
      </td>
      <td className="px-2 py-1">
        <div className="flex items-center gap-0.5">
          {row.isValid && <CheckCircle2 className="w-4 h-4 text-positive mr-1" />}
          <TooltipTrigger delay={300}>
            <Button
              onPress={() => onDuplicate(row.id)}
              className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-colors opacity-0 group-hover:opacity-100"
            >
              <Copy className="w-3.5 h-3.5" />
            </Button>
            <Tooltip className="bg-surface-elevated text-foreground text-xs px-2.5 py-1.5 rounded-md shadow-lg border border-border">
              <OverlayArrow>
                <svg width={8} height={8} viewBox="0 0 8 8" className="fill-surface-elevated stroke-border">
                  <path d="M0 0 L4 4 L8 0" />
                </svg>
              </OverlayArrow>
              Dupliquer
            </Tooltip>
          </TooltipTrigger>
          <TooltipTrigger delay={300}>
            <Button
              onPress={() => onRemove(row.id)}
              isDisabled={!canDelete}
              className="p-1.5 text-muted-foreground hover:text-negative hover:bg-negative-muted rounded transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground opacity-0 group-hover:opacity-100 disabled:opacity-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
            <Tooltip className="bg-surface-elevated text-foreground text-xs px-2.5 py-1.5 rounded-md shadow-lg border border-border">
              <OverlayArrow>
                <svg width={8} height={8} viewBox="0 0 8 8" className="fill-surface-elevated stroke-border">
                  <path d="M0 0 L4 4 L8 0" />
                </svg>
              </OverlayArrow>
              Supprimer
            </Tooltip>
          </TooltipTrigger>
        </div>
      </td>
    </tr>
  )
}
