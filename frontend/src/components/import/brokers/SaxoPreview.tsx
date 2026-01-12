import {
  CheckCircle2,
  Plus,
  Loader2,
} from 'lucide-react'
import type { PreviewResult } from '@/types'
import { formatDate } from '@/lib/utils'

interface SaxoPreviewProps {
  portfolioName: string
  previewData: PreviewResult
  onImport: () => void
  onReset: () => void
  isImporting: boolean
}

export function SaxoPreview({
  portfolioName,
  previewData,
  onImport,
  onReset,
  isImporting,
}: SaxoPreviewProps) {
  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <h2 className="font-display text-lg text-foreground mb-4">Résumé de l'import</h2>
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center p-3 bg-muted rounded-lg">
            <p className="text-2xl font-display text-foreground">{previewData.total_rows}</p>
            <p className="text-xs text-muted-foreground">Total Opérations</p>
          </div>
          <div className="text-center p-3 bg-positive-muted rounded-lg">
            <p className="text-2xl font-display text-positive">
              {previewData.items.filter((i) => i.asset_exists).length}
            </p>
            <p className="text-xs text-positive/80">Actifs existants</p>
          </div>
          <div className="text-center p-3 bg-accent-muted rounded-lg">
            <p className="text-2xl font-display text-accent">
              {previewData.new_assets.length}
            </p>
            <p className="text-xs text-accent/80">Nouveaux actifs</p>
          </div>
          <div className="text-center p-3 bg-negative-muted rounded-lg">
            <p className="text-2xl font-display text-negative">
              {previewData.errors.length}
            </p>
            <p className="text-xs text-negative/80">Erreurs</p>
          </div>
        </div>

        {/* New Assets */}
        {previewData.new_assets.length > 0 && (
          <div className="mt-4 p-3 bg-accent-muted/50 rounded-lg">
            <p className="text-sm font-medium text-accent mb-1 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Actifs à créer :
            </p>
            <p className="text-sm text-accent/80">{previewData.new_assets.join(', ')}</p>
          </div>
        )}

        {/* Errors */}
        {previewData.errors.length > 0 && (
          <div className="mt-4 p-3 bg-negative-muted/50 rounded-lg">
            <p className="text-sm font-medium text-negative mb-1">Erreurs de parsing :</p>
            <ul className="text-sm text-negative/80 list-disc list-inside">
              {previewData.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Import Button */}
        <div className="mt-6 flex items-center gap-4">
          <button
            onClick={onImport}
            disabled={isImporting || previewData.total_rows === 0}
            className="flex items-center gap-2 px-6 py-2.5 bg-positive text-white font-medium rounded-lg hover:bg-positive/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isImporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Importer {previewData.total_rows} opérations
          </button>
          <button
            onClick={onReset}
            className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Annuler
          </button>
          <p className="text-xs text-muted-foreground">
            Vers : <span className="text-foreground">{portfolioName}</span>
          </p>
        </div>
      </div>

      {/* Verification Tables */}
      <div className="grid grid-cols-2 gap-4">
        {/* Open Positions */}
        {previewData.open_positions && previewData.open_positions.length > 0 && (
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-muted/30">
              <h3 className="font-display text-sm text-foreground">
                Positions (du rapport)
              </h3>
            </div>
            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">Symbole</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">Qté</th>
                    <th className="px-3 py-2 text-center font-medium text-muted-foreground">Dev.</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">PRU</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">Valeur</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">P/L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewData.open_positions.map((pos, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      <td className="px-3 py-1.5 font-medium">{pos.symbol}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">
                        {parseFloat(pos.quantity).toFixed(4)}
                      </td>
                      <td className="px-3 py-1.5 text-center">{pos.currency}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">
                        {parseFloat(pos.cost_basis).toFixed(2)}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums">
                        {parseFloat(pos.market_value).toFixed(2)}
                      </td>
                      <td className={`px-3 py-1.5 text-right tabular-nums ${
                        parseFloat(pos.unrealized_pnl) >= 0 ? 'text-positive' : 'text-negative'
                      }`}>
                        {parseFloat(pos.unrealized_pnl).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Cash Summary */}
        {previewData.cash_summary && previewData.cash_summary.length > 0 && (
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-muted/30">
              <h3 className="font-display text-sm text-foreground">
                Cash (du rapport)
              </h3>
            </div>
            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">Devise</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">Solde</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">Dépôts</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">Div.</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">W/H Tax</th>
                    <th className="px-3 py-2 text-right font-medium text-muted-foreground">Comm.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewData.cash_summary.map((cash, i) => (
                    <tr key={i} className="hover:bg-muted/30">
                      <td className="px-3 py-1.5 font-medium">{cash.currency}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums font-medium">
                        {parseFloat(cash.ending_cash).toFixed(2)}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-positive">
                        {parseFloat(cash.total_deposits) > 0 ? `+${parseFloat(cash.total_deposits).toFixed(2)}` : '-'}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-accent">
                        {parseFloat(cash.total_dividends) > 0 ? parseFloat(cash.total_dividends).toFixed(2) : '-'}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-negative">
                        {parseFloat(cash.total_withholding_tax) > 0 ? `-${parseFloat(cash.total_withholding_tax).toFixed(2)}` : '-'}
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">
                        {parseFloat(cash.total_commissions) > 0 ? `-${parseFloat(cash.total_commissions).toFixed(2)}` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Operations Table */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-lg text-foreground">
            Opérations à importer ({previewData.items.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  #
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Symbole
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Qté
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Prix
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Montant
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Dev.
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Frais
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Taxes
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  FX Rate
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Actif
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {previewData.items.map((item) => (
                <tr key={item.row_number} className="hover:bg-muted/30">
                  <td className="px-4 py-2 text-muted-foreground tabular-nums">
                    {item.row_number}
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${
                        item.transaction_type === 'BUY'
                          ? 'bg-positive-muted text-positive'
                          : item.transaction_type === 'SELL'
                          ? 'bg-negative-muted text-negative'
                          : item.transaction_type === 'DIVIDEND'
                          ? 'bg-accent-muted text-accent'
                          : item.transaction_type === 'DEPOSIT'
                          ? 'bg-primary-muted text-primary'
                          : item.transaction_type === 'WITHDRAWAL'
                          ? 'bg-negative-muted text-negative'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {item.transaction_type}
                    </span>
                  </td>
                  <td className="px-4 py-2 tabular-nums">{formatDate(item.execution_date)}</td>
                  <td className="px-4 py-2 font-medium">
                    {item.symbol || '-'}
                    {item.isin && (
                      <span className="ml-1 text-xs text-muted-foreground">({item.isin})</span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {item.quantity ? parseFloat(item.quantity).toFixed(4) : '-'}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {item.price ? parseFloat(item.price).toFixed(2) : '-'}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums font-medium">
                    {parseFloat(item.amount).toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-center text-xs">{item.currency}</td>
                  <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                    {parseFloat(item.fees) > 0 ? parseFloat(item.fees).toFixed(2) : '-'}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                    {parseFloat(item.taxes) > 0 ? parseFloat(item.taxes).toFixed(2) : '-'}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                    {item.fx_rate && parseFloat(item.fx_rate) !== 1
                      ? parseFloat(item.fx_rate).toFixed(4)
                      : '-'}
                  </td>
                  <td className="px-4 py-2 text-center">
                    {item.asset_exists ? (
                      <CheckCircle2 className="w-4 h-4 text-positive inline" />
                    ) : (
                      <Plus className="w-4 h-4 text-accent inline" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
