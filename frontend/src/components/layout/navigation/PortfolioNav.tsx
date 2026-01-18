import { Link } from '@tanstack/react-router'
import { Wallet, Briefcase } from 'lucide-react'
import { usePortfolios } from '@/hooks/usePortfolios'

interface PortfolioNavProps {
  currentPath: string
}

export function PortfolioNav({ currentPath }: PortfolioNavProps) {
  const { data: portfolios, isLoading } = usePortfolios()
  const isActive = currentPath.startsWith('/portfolios')

  return (
    <div>
      <Link
        to="/portfolios"
        className={`
          w-full flex items-center gap-3 px-4 py-3 text-sm font-medium
          border-l-3 transition-all duration-150
          ${isActive
            ? 'text-primary bg-primary-muted border-primary'
            : 'text-muted-foreground border-transparent hover:text-foreground hover:bg-muted'
          }
        `}
      >
        <Wallet className="w-5 h-5" />
        Portefeuilles
      </Link>

      <div className="ml-4 border-l border-border">
        {isLoading ? (
          <div className="pl-6 pr-4 py-2 text-xs text-muted-foreground">
            Chargement...
          </div>
        ) : (
          portfolios?.map((portfolio) => (
            <Link
              key={portfolio.id}
              to="/portfolios/$portfolioId"
              params={{ portfolioId: String(portfolio.id) }}
              className={`
                flex items-center gap-2 pl-6 pr-4 py-2 text-sm
                transition-colors duration-150
                ${currentPath === `/portfolios/${portfolio.id}`
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground'
                }
              `}
            >
              <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{portfolio.name}</span>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
