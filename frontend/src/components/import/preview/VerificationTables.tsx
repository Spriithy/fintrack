import type { OpenPosition, CashSummary } from '@/types'

interface VerificationTablesProps {
  openPositions?: OpenPosition[]
  cashSummary?: CashSummary[]
}

export function VerificationTables({ openPositions, cashSummary }: VerificationTablesProps) {
  if ((!openPositions || openPositions.length === 0) && (!cashSummary || cashSummary.length === 0)) {
    return null
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      {openPositions && openPositions.length > 0 && (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <h3 className="font-display text-sm text-foreground">Positions (du rapport)</h3>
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
                {openPositions.map((pos, i) => (
                  <tr key={i} className="hover:bg-muted/30">
                    <td className="px-3 py-1.5 font-medium">{pos.symbol}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{parseFloat(pos.quantity).toFixed(4)}</td>
                    <td className="px-3 py-1.5 text-center">{pos.currency}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{parseFloat(pos.cost_basis).toFixed(2)}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{parseFloat(pos.market_value).toFixed(2)}</td>
                    <td className={`px-3 py-1.5 text-right tabular-nums ${parseFloat(pos.unrealized_pnl) >= 0 ? 'text-positive' : 'text-negative'}`}>
                      {parseFloat(pos.unrealized_pnl).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {cashSummary && cashSummary.length > 0 && (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <h3 className="font-display text-sm text-foreground">Cash (du rapport)</h3>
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
                {cashSummary.map((cash, i) => (
                  <tr key={i} className="hover:bg-muted/30">
                    <td className="px-3 py-1.5 font-medium">{cash.currency}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums font-medium">{parseFloat(cash.ending_cash).toFixed(2)}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-positive">{parseFloat(cash.total_deposits) > 0 ? `+${parseFloat(cash.total_deposits).toFixed(2)}` : '-'}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-accent">{parseFloat(cash.total_dividends) > 0 ? parseFloat(cash.total_dividends).toFixed(2) : '-'}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-negative">{parseFloat(cash.total_withholding_tax) > 0 ? `-${parseFloat(cash.total_withholding_tax).toFixed(2)}` : '-'}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">{parseFloat(cash.total_commissions) > 0 ? `-${parseFloat(cash.total_commissions).toFixed(2)}` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
