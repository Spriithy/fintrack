import { Building2 } from 'lucide-react'

interface ErrorStateProps {
  onRetry: () => void
  onBack: () => void
  isFetching: boolean
}

export function ErrorState({ onRetry, onBack, isFetching }: ErrorStateProps) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center max-w-md px-6">
        <div className="w-16 h-16 rounded-full bg-negative-muted flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-8 h-8 text-negative" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">
          Erreur de chargement
        </h2>
        <p className="text-muted-foreground mb-4">
          Impossible de charger les comptes du courtier.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={onRetry}
            disabled={isFetching}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
          >
            {isFetching ? 'Chargement...' : 'Reessayer'}
          </button>
          <button
            onClick={onBack}
            className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            Retour aux parametres
          </button>
        </div>
      </div>
    </div>
  )
}
