import type { ReactNode } from 'react'
import { Sidebar, type PageType } from './Sidebar'

interface AppLayoutProps {
  children: ReactNode
  currentPage: PageType
  onNavigate: (page: PageType) => void
  onLogout: () => void
}

export function AppLayout({ children, currentPage, onNavigate, onLogout }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        currentPage={currentPage}
        onNavigate={onNavigate}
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
