import { Loader2 } from 'lucide-react'

export function ImportInProgress() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <Loader2 className="w-10 h-10 animate-spin mx-auto mb-4 text-primary" />
        <h2 className="text-lg font-semibold text-foreground mb-2">
          Import en cours...
        </h2>
        <p className="text-muted-foreground">
          Synchronisation des transactions depuis Saxo Bank.
          <br />
          Cette operation peut prendre quelques instants.
        </p>
      </div>
    </div>
  )
}
