import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'

interface AppLayoutProps {
  children: ReactNode
  currentPath: string
  onLogout: () => void
}

export function AppLayout({ children, currentPath, onLogout }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        currentPath={currentPath}
        onLogout={onLogout}
      />
      <main className="ml-60 min-h-screen">
        <div className="p-6 lg:p-8 max-w-[1600px]">
          {children}
        </div>
      </main>
    </div>
  )
}
