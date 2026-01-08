'use client'

import { useState } from 'react'
import { Button, Form, TextField, Label, Input } from 'react-aria-components'
import { useLogin } from '@/hooks/useAuth'
import { TrendingUp, ArrowRight, AlertCircle } from 'lucide-react'

interface LoginPageProps {
  onSuccess: () => void
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const login = useLogin()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    try {
      await login.mutateAsync({ username, password })
      onSuccess()
    } catch {
      setError('Identifiants incorrects')
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden">
        {/* Decorative gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-primary-hover" />

        {/* Decorative pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-primary-foreground" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 text-primary-foreground">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-primary-foreground/10 flex items-center justify-center backdrop-blur-sm">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="font-display text-2xl">Patrimoine</span>
            </div>
            <p className="text-primary-foreground/60 text-sm">Investment Tracker</p>
          </div>

          <div className="space-y-8">
            <blockquote className="space-y-4">
              <p className="font-display text-4xl leading-tight">
                "Le patrimoine se construit<br />
                avec patience et<br />
                persévérance."
              </p>
              <footer className="text-primary-foreground/60 text-sm">
                — Sagesse financière
              </footer>
            </blockquote>

            <div className="flex gap-8 pt-8 border-t border-primary-foreground/10">
              <div>
                <p className="font-display text-3xl">Multi</p>
                <p className="text-sm text-primary-foreground/60">Courtiers</p>
              </div>
              <div>
                <p className="font-display text-3xl">Temps</p>
                <p className="text-sm text-primary-foreground/60">Réel</p>
              </div>
              <div>
                <p className="font-display text-3xl">Privé</p>
                <p className="text-sm text-primary-foreground/60">& Sécurisé</p>
              </div>
            </div>
          </div>

          <p className="text-xs text-primary-foreground/40">
            © {new Date().getFullYear()} Patrimoine. Tous droits réservés.
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-background">
        <div className="w-full max-w-md animate-fade-in-up">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <span className="font-display text-xl text-foreground block">Patrimoine</span>
              <span className="text-xs text-muted-foreground">Investment Tracker</span>
            </div>
          </div>

          {/* Welcome Text */}
          <div className="mb-10">
            <h1 className="font-display text-4xl text-foreground mb-3">
              Bienvenue
            </h1>
            <p className="text-muted-foreground">
              Connectez-vous pour accéder à votre espace personnel
            </p>
          </div>

          {/* Login Form */}
          <Form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="flex items-center gap-3 p-4 text-sm text-negative bg-negative-muted rounded-lg animate-scale-in">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <TextField className="space-y-2">
              <Label className="text-sm font-medium text-foreground">
                Identifiant
              </Label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                placeholder="Entrez votre identifiant"
                required
              />
            </TextField>

            <TextField className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium text-foreground">
                  Mot de passe
                </Label>
                <a href="#" className="text-xs text-muted-foreground hover:text-primary transition-colors">
                  Mot de passe oublié ?
                </a>
              </div>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-surface border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                placeholder="Entrez votre mot de passe"
                required
              />
            </TextField>

            <Button
              type="submit"
              isDisabled={login.isPending}
              className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-background transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {login.isPending ? (
                <span>Connexion en cours...</span>
              ) : (
                <>
                  <span>Se connecter</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </Button>
          </Form>

          {/* Decorative divider */}
          <div className="mt-10 divider-ornament text-xs">
            Espace sécurisé
          </div>

          {/* Security note */}
          <p className="mt-6 text-center text-xs text-muted-foreground">
            Vos données sont chiffrées et stockées de manière sécurisée.
            <br />
            Nous ne partageons jamais vos informations financières.
          </p>
        </div>
      </div>
    </div>
  )
}
