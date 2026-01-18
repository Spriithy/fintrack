'use client'

import { createFileRoute, Outlet, redirect, useNavigate, useLocation } from '@tanstack/react-router'
import { Sidebar } from '@/components/layout/Sidebar'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('access_token')
      if (!token) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw redirect({ to: '/login' })
      }
    }
  },
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    void navigate({ to: '/login' })
  }

  // Determine current page from URL path
  const currentPath = location.pathname

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        currentPath={currentPath}
        onLogout={handleLogout}
      />
      <main className="ml-60 min-h-screen">
        <div className="p-6 lg:p-8 max-w-[1600px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
