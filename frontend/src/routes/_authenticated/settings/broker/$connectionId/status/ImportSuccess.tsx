import { CheckCircle2 } from 'lucide-react'

interface ImportSuccessProps {
  results: { portfolio_name: string; transactions_imported: number }[]
}

export function ImportSuccess({ results }: ImportSuccessProps) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center max-w-md px-6">
        <div className="w-16 h-16 rounded-full bg-positive-muted flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-positive" />
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">
          Import termine
        </h2>
        <div className="space-y-2 mb-4">
          {results.map((result, idx) => (
            <p key={idx} className="text-muted-foreground">
              <span className="text-foreground font-medium">{result.portfolio_name}</span>
              {' - '}
              {result.transactions_imported} transaction{result.transactions_imported !== 1 ? 's' : ''} importee{result.transactions_imported !== 1 ? 's' : ''}
            </p>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Redirection vers vos portfolios...
        </p>
      </div>
    </div>
  )
}
