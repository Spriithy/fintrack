import { CheckCircle2 } from 'lucide-react'
import type { ImportResult } from '@/types'

interface ImportCompleteProps {
  importResult: ImportResult
  onReset: () => void
}

export function ImportComplete({ importResult, onReset }: ImportCompleteProps) {
  return (
    <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="w-8 h-8 text-positive" />
        <div>
          <h2 className="font-display text-lg text-foreground">Import Complete</h2>
          <p className="text-sm text-muted-foreground">
            Successfully imported {importResult.success_count} operations
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mt-4">
        <div className="text-center p-3 bg-muted rounded-lg">
          <p className="text-2xl font-display text-foreground">{importResult.total_rows}</p>
          <p className="text-xs text-muted-foreground">Total</p>
        </div>
        <div className="text-center p-3 bg-positive-muted rounded-lg">
          <p className="text-2xl font-display text-positive">{importResult.success_count}</p>
          <p className="text-xs text-positive/80">Success</p>
        </div>
        <div className="text-center p-3 bg-negative-muted rounded-lg">
          <p className="text-2xl font-display text-negative">{importResult.error_count}</p>
          <p className="text-xs text-negative/80">Errors</p>
        </div>
        <div className="text-center p-3 bg-muted rounded-lg">
          <p className="text-2xl font-display text-muted-foreground">
            {importResult.skipped_count}
          </p>
          <p className="text-xs text-muted-foreground">Skipped</p>
        </div>
      </div>

      {importResult.created_assets.length > 0 && (
        <div className="p-3 bg-accent-muted/50 rounded-lg">
          <p className="text-sm font-medium text-accent mb-1">
            New assets created ({importResult.created_assets.length}):
          </p>
          <p className="text-sm text-accent/80">{importResult.created_assets.join(', ')}</p>
        </div>
      )}

      {importResult.error_count > 0 && (
        <div className="p-3 bg-negative-muted/50 rounded-lg max-h-40 overflow-y-auto">
          <p className="text-sm font-medium text-negative mb-1">Errors:</p>
          {importResult.items
            .filter((i) => i.status === 'error')
            .map((item, idx) => (
              <p key={idx} className="text-xs text-negative/80">
                Row {item.row_number}: {item.error_message}
              </p>
            ))}
        </div>
      )}

      <button
        onClick={onReset}
        className="px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-colors"
      >
        Import Another File
      </button>
    </div>
  )
}
