import { Link } from '@tanstack/react-router'
import { CheckCircle2 } from 'lucide-react'
import type { ImportResult } from '@/types'

interface ImportCompleteProps {
  result: ImportResult
  portfolioId: number | null
  onReset: () => void
}

export function ImportComplete({ result, portfolioId, onReset }: ImportCompleteProps) {
  return (
    <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="w-8 h-8 text-positive" />
        <div>
          <h2 className="font-display text-lg text-foreground">Import terminé</h2>
          <p className="text-sm text-muted-foreground">
            {result.success_count} opérations importées avec succès
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mt-4">
        <div className="text-center p-3 bg-muted rounded-lg">
          <p className="text-2xl font-display text-foreground">{result.total_rows}</p>
          <p className="text-xs text-muted-foreground">Total</p>
        </div>
        <div className="text-center p-3 bg-positive-muted rounded-lg">
          <p className="text-2xl font-display text-positive">{result.success_count}</p>
          <p className="text-xs text-positive/80">Succès</p>
        </div>
        <div className="text-center p-3 bg-negative-muted rounded-lg">
          <p className="text-2xl font-display text-negative">{result.error_count}</p>
          <p className="text-xs text-negative/80">Erreurs</p>
        </div>
        <div className="text-center p-3 bg-muted rounded-lg">
          <p className="text-2xl font-display text-muted-foreground">
            {result.skipped_count}
          </p>
          <p className="text-xs text-muted-foreground">Ignorés</p>
        </div>
      </div>

      {result.created_assets.length > 0 && (
        <div className="p-3 bg-accent-muted/50 rounded-lg">
          <p className="text-sm font-medium text-accent mb-1">
            Nouveaux actifs créés ({result.created_assets.length}) :
          </p>
          <p className="text-sm text-accent/80">{result.created_assets.join(', ')}</p>
        </div>
      )}

      {result.error_count > 0 && (
        <div className="p-3 bg-negative-muted/50 rounded-lg max-h-40 overflow-y-auto">
          <p className="text-sm font-medium text-negative mb-1">Erreurs :</p>
          {result.items
            .filter((i) => i.status === 'error')
            .map((item, idx) => (
              <p key={idx} className="text-xs text-negative/80">
                Ligne {item.row_number}: {item.error_message}
              </p>
            ))}
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <button
          onClick={onReset}
          className="px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-colors"
        >
          Nouvel import
        </button>
        {portfolioId && (
          <Link
            to="/portfolios/$portfolioId"
            params={{ portfolioId: String(portfolioId) }}
            className="px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-colors"
          >
            Voir le portfolio
          </Link>
        )}
      </div>
    </div>
  )
}
