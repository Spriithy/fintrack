import { useState, useEffect } from 'react'
import { PortfoliosPage } from './components/portfolios'
import { LoginPage } from './components/auth/LoginPage'
import { AppLayout, type PageType } from './components/layout'
import { DashboardPage } from './components/dashboard'
import { ImportTestPage } from './components/import'
import { AdminPage } from './components/admin'
import { TrendingUp } from 'lucide-react'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState<PageType>('dashboard')
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<number | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    setIsAuthenticated(!!token)
    setIsLoading(false)
  }, [])

  const handleLogin = () => {
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    setIsAuthenticated(false)
  }

  const handleNavigate = (page: PageType) => {
    setCurrentPage(page)
    if (page !== 'portfolios') {
      setSelectedPortfolioId(null)
    }
  }

  const handleSelectPortfolio = (portfolioId: number) => {
    setSelectedPortfolioId(portfolioId)
    setCurrentPage('portfolios')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-fade-in flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground text-sm">Chargement...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPage onSuccess={handleLogin} />
  }

  return (
    <AppLayout
      currentPage={currentPage}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      {currentPage === 'dashboard' && (
        <DashboardPage onSelectPortfolio={handleSelectPortfolio} />
      )}
      {currentPage === 'portfolios' && (
        <PortfoliosPage initialSelectedId={selectedPortfolioId} />
      )}
      {currentPage === 'import-test' && <ImportTestPage />}
      {currentPage === 'admin' && <AdminPage />}
    </AppLayout>
  )
}

export default App
