import { useState, useEffect } from 'react'
import { TrendingUp, LayoutDashboard, Wallet, LogOut, Palette, Upload, Settings } from 'lucide-react'

export type PageType = 'dashboard' | 'portfolios' | 'import-test' | 'admin'

interface SidebarProps {
  currentPage: PageType
  onNavigate: (page: PageType) => void
  onLogout: () => void
}

interface NavItemProps {
  icon: React.ReactNode
  label: string
  isActive: boolean
  onClick: () => void
}

// Accent color presets
const ACCENT_COLORS = [
  { name: 'Blue', value: '#3B82F6', hover: '#2563EB' },
  { name: 'Teal', value: '#14B8A6', hover: '#0D9488' },
  { name: 'Purple', value: '#8B5CF6', hover: '#7C3AED' },
  { name: 'Pink', value: '#EC4899', hover: '#DB2777' },
  { name: 'Orange', value: '#F97316', hover: '#EA580C' },
  { name: 'Emerald', value: '#10B981', hover: '#059669' },
]

function NavItem({ icon, label, isActive, onClick }: NavItemProps) {
  return (
    <button
      onClick={onClick}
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
    </button>
  )
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function Sidebar({ currentPage, onNavigate, onLogout }: SidebarProps) {
  const [selectedColor, setSelectedColor] = useState(() => {
    return localStorage.getItem('accent-color') || ACCENT_COLORS[0].value
  })

  useEffect(() => {
    const color = ACCENT_COLORS.find(c => c.value === selectedColor) || ACCENT_COLORS[0]
    document.documentElement.style.setProperty('--color-primary', color.value)
    document.documentElement.style.setProperty('--color-primary-hover', color.hover)
    document.documentElement.style.setProperty('--color-primary-muted', hexToRgba(color.value, 0.15))
    localStorage.setItem('accent-color', color.value)
  }, [selectedColor])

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
          isActive={currentPage === 'dashboard'}
          onClick={() => onNavigate('dashboard')}
        />
        <NavItem
          icon={<Wallet className="w-5 h-5" />}
          label="Portefeuilles"
          isActive={currentPage === 'portfolios'}
          onClick={() => onNavigate('portfolios')}
        />

        <div className="px-3 mb-2 mt-6">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70 font-medium px-1">
            Outils
          </span>
        </div>
        <NavItem
          icon={<Upload className="w-5 h-5" />}
          label="Import IBKR"
          isActive={currentPage === 'import-test'}
          onClick={() => onNavigate('import-test')}
        />
        <NavItem
          icon={<Settings className="w-5 h-5" />}
          label="Administration"
          isActive={currentPage === 'admin'}
          onClick={() => onNavigate('admin')}
        />
      </nav>

      {/* Color Picker */}
      <div className="border-t border-border px-4 py-3">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground/70 font-medium mb-2">
          <Palette className="w-3 h-3" />
          Accent
        </div>
        <div className="flex gap-1.5">
          {ACCENT_COLORS.map((color) => (
            <button
              key={color.value}
              onClick={() => setSelectedColor(color.value)}
              className={`w-6 h-6 rounded-full transition-all ${
                selectedColor === color.value
                  ? 'ring-2 ring-offset-2 ring-offset-surface ring-white/50 scale-110'
                  : 'hover:scale-110'
              }`}
              style={{ backgroundColor: color.value }}
              title={color.name}
            />
          ))}
        </div>
      </div>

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
