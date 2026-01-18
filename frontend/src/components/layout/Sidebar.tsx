'use client'

import { Button } from 'react-aria-components'
import { TrendingUp, LayoutDashboard, LogOut, Upload, Settings, Wrench } from 'lucide-react'
import { NavItem, PortfolioNav } from './navigation'

interface SidebarProps {
  currentPath: string
  onLogout: () => void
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
        <Button
          onPress={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-muted-foreground hover:text-negative hover:bg-negative/10 rounded-lg transition-colors outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50"
        >
          <LogOut className="w-4 h-4" />
          Deconnexion
        </Button>
      </div>
    </aside>
  )
}
