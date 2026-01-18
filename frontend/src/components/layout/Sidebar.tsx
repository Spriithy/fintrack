'use client'

import { Link } from '@tanstack/react-router'
import { TrendingUp, LayoutDashboard, Wallet, LogOut, Upload, Settings, Briefcase, Wrench } from 'lucide-react'
import { usePortfolios } from '@/hooks/usePortfolios'

interface SidebarProps {
  currentPath: string
  onLogout: () => void
}

interface NavItemProps {
  icon: React.ReactNode
  label: string
  to: string
  isActive: boolean
}

function NavItem({ icon, label, to, isActive }: NavItemProps) {
  return (
    <Link
      to={to}
      className={`
        w-full flex items-center gap-3 px-4 py-3 text-sm font-medium
        border-l-3 transition-all duration-150
        ${isActive
          ? 'text-primary bg-primary-muted border-primary'
          : 'text-muted-foreground border-transparent hover:text-foreground hover:bg-muted'
        }
      `}
    >
      {icon}
      {label}
    </Link>
  )
}

interface PortfolioNavProps {
  currentPath: string
}

function PortfolioNav({ currentPath }: PortfolioNavProps) {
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

export function Sidebar({ currentPath, onLogout }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 w-60 bg-surface border-r border-border z-40 flex flex-col">
      {/* Logo & Brand */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-border">
        <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-sm">
          <TrendingUp className="w-5 h-5 text-primary-foreground" />
        </div>
        <div className="flex flex-col">
          <span className="font-display text-lg tracking-tight text-foreground">
            Patrimoine
          </span>
          <span className="text-[9px] uppercase tracking-widest text-muted-foreground -mt-0.5">
            Investment Tracker
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4">
        <div className="px-3 mb-2">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-medium px-1">
            Navigation
          </span>
        </div>
        <NavItem
          icon={<LayoutDashboard className="w-5 h-5" />}
          label="Tableau de bord"
          to="/dashboard"
          isActive={currentPath === '/dashboard'}
        />
        <PortfolioNav currentPath={currentPath} />

        <div className="px-3 mb-2 mt-6">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-medium px-1">
            Outils
          </span>
        </div>
        <NavItem
          icon={<Upload className="w-5 h-5" />}
          label="Import données"
          to="/import"
          isActive={currentPath === '/import'}
        />
        <NavItem
          icon={<Settings className="w-5 h-5" />}
          label="Parametres"
          to="/settings"
          isActive={currentPath.startsWith('/settings')}
        />
        <NavItem
          icon={<Wrench className="w-5 h-5" />}
          label="Administration"
          to="/admin"
          isActive={currentPath === '/admin'}
        />
      </nav>

      {/* User Section */}
      <div className="border-t border-border p-4">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-muted-foreground hover:text-negative hover:bg-negative/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Deconnexion
        </button>
      </div>
    </aside>
  )
}
