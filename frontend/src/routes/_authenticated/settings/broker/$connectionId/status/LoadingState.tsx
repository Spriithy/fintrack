import { Loader2 } from 'lucide-react'

export function LoadingState() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
        <p className="text-muted-foreground mb-4">Chargement des comptes...</p>
        <p className="text-sm text-muted-foreground/60">
          Connexion a Saxo Bank en cours...
        </p>
      </div>
    </div>
  )
}
