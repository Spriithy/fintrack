import { CheckCircle2, Plus, Loader2 } from 'lucide-react'
import type { PreviewResult } from '@/types'

interface PreviewSummaryProps {
  previewData: PreviewResult
  portfolioName: string
  onImport: () => void
  onReset: () => void
  isImporting: boolean
}

export function PreviewSummary({ previewData, portfolioName, onImport, onReset, isImporting }: PreviewSummaryProps) {
  return (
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
          <p className="text-2xl font-display text-accent">{previewData.new_assets.length}</p>
          <p className="text-xs text-accent/80">Nouveaux actifs</p>
        </div>
        <div className="text-center p-3 bg-negative-muted rounded-lg">
          <p className="text-2xl font-display text-negative">{previewData.errors.length}</p>
          <p className="text-xs text-negative/80">Erreurs</p>
        </div>
      </div>

      {previewData.new_assets.length > 0 && (
        <div className="mt-4 p-3 bg-accent-muted/50 rounded-lg">
          <p className="text-sm font-medium text-accent mb-1 flex items-center gap-2">
            <Plus className="w-4 h-4" />Actifs à créer :
          </p>
          <p className="text-sm text-accent/80">{previewData.new_assets.join(', ')}</p>
        </div>
      )}

      {previewData.errors.length > 0 && (
        <div className="mt-4 p-3 bg-negative-muted/50 rounded-lg">
          <p className="text-sm font-medium text-negative mb-1">Erreurs de parsing :</p>
          <ul className="text-sm text-negative/80 list-disc list-inside">
            {previewData.errors.map((err, i) => <li key={i}>{err}</li>)}
          </ul>
        </div>
      )}

      <div className="mt-6 flex items-center gap-4">
        <button onClick={onImport} disabled={isImporting || previewData.total_rows === 0}
          className="flex items-center gap-2 px-6 py-2.5 bg-positive text-white font-medium rounded-lg hover:bg-positive/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
          {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          Importer {previewData.total_rows} opérations
        </button>
        <button onClick={onReset} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          Annuler
        </button>
        <p className="text-xs text-muted-foreground">Vers : <span className="text-foreground">{portfolioName}</span></p>
      </div>
    </div>
  )
}
