import { useState, useEffect } from 'react'
import { PortfoliosPage } from './components/portfolios'
import { LoginPage } from './components/auth/LoginPage'
import { TrendingUp, LogOut, Wallet } from 'lucide-react'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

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
    <div className="min-h-screen bg-background">
      {/* Elegant Header */}
      <header className="sticky top-0 z-50 bg-surface/80 backdrop-blur-md border-b border-border">
        <div className="mx-auto px-6 lg:px-10 xl:px-16">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Brand */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-sm">
                <TrendingUp className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-xl tracking-tight text-foreground">
                  Patrimoine
                </span>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground -mt-0.5">
                  Investment Tracker
                </span>
              </div>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              <a
                href="#"
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-foreground bg-muted rounded-lg transition-colors"
              >
                <Wallet className="w-4 h-4" />
                Portefeuilles
              </a>
            </nav>

            {/* User Actions */}
            <div className="flex items-center gap-4">
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
              >
                <LogOut className="w-4 h-4 group-hover:text-negative transition-colors" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto px-6 lg:px-10 xl:px-16 py-8">
        <PortfoliosPage />
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-border-subtle mt-auto">
        <div className="mx-auto px-6 lg:px-10 xl:px-16 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
            <p>
              <span className="font-display-medium">Patrimoine</span> — Gestion de patrimoine personnelle
            </p>
            <p className="text-xs">
              Données à jour au {new Date().toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
