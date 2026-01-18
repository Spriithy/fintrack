import { CheckCircle2, Plus } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import type { PreviewItem } from '@/types'

interface OperationsTableProps {
  items: PreviewItem[]
  showFxRate?: boolean
}

export function OperationsTable({ items, showFxRate = false }: OperationsTableProps) {
  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-border">
        <h2 className="font-display text-lg text-foreground">Opérations à importer ({items.length})</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">#</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Type</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Symbole</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Qté</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Prix</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Montant</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">Dev.</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Frais</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Taxes</th>
              {showFxRate && <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">FX Rate</th>}
              <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">Actif</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.row_number} className="hover:bg-muted/30">
                <td className="px-4 py-2 text-muted-foreground tabular-nums">{item.row_number}</td>
                <td className="px-4 py-2">
                  <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${
                    item.transaction_type === 'BUY' ? 'bg-positive-muted text-positive'
                    : item.transaction_type === 'SELL' ? 'bg-negative-muted text-negative'
                    : item.transaction_type === 'DIVIDEND' ? 'bg-accent-muted text-accent'
                    : item.transaction_type === 'DEPOSIT' ? 'bg-primary-muted text-primary'
                    : item.transaction_type === 'WITHDRAWAL' ? 'bg-negative-muted text-negative'
                    : 'bg-muted text-muted-foreground'
                  }`}>{item.transaction_type}</span>
                </td>
                <td className="px-4 py-2 tabular-nums">{formatDate(item.execution_date)}</td>
                <td className="px-4 py-2 font-medium">
                  {item.symbol ?? '-'}
                  {item.isin && <span className="ml-1 text-xs text-muted-foreground">({item.isin})</span>}
                </td>
                <td className="px-4 py-2 text-right tabular-nums">{item.quantity ? parseFloat(item.quantity).toFixed(4) : '-'}</td>
                <td className="px-4 py-2 text-right tabular-nums">{item.price ? parseFloat(item.price).toFixed(2) : '-'}</td>
                <td className="px-4 py-2 text-right tabular-nums font-medium">{parseFloat(item.amount).toFixed(2)}</td>
                <td className="px-4 py-2 text-center text-xs">{item.currency}</td>
                <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">{parseFloat(item.fees) > 0 ? parseFloat(item.fees).toFixed(2) : '-'}</td>
                <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">{parseFloat(item.taxes) > 0 ? parseFloat(item.taxes).toFixed(2) : '-'}</td>
                {showFxRate && (
                  <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                    {item.fx_rate && parseFloat(item.fx_rate) !== 1 ? parseFloat(item.fx_rate).toFixed(4) : '-'}
                  </td>
                )}
                <td className="px-4 py-2 text-center">
                  {item.asset_exists ? <CheckCircle2 className="w-4 h-4 text-positive inline" /> : <Plus className="w-4 h-4 text-accent inline" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
