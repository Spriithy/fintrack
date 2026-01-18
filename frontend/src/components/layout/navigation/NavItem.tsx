import { Link } from '@tanstack/react-router'

interface NavItemProps {
  icon: React.ReactNode
  label: string
  to: string
  isActive: boolean
}

export function NavItem({ icon, label, to, isActive }: NavItemProps) {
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
