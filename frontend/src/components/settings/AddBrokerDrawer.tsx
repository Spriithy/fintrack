import { useState } from 'react'
import { Building2, ExternalLink, Loader2, ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { Drawer } from '@/components/ui/Drawer'
import { useSaxoInit } from '@/hooks/useBrokerConnections'

interface AddBrokerDrawerProps {
  isOpen: boolean
  onClose: () => void
}

interface BrokerOption {
  id: string
  name: string
  description: string
  available: boolean
}

const AVAILABLE_BROKERS: BrokerOption[] = [
  {
    id: 'saxo',
    name: 'Saxo Bank',
    description: 'Connectez votre compte Saxo Bank pour synchroniser vos transactions',
    available: true,
  },
  {
    id: 'ibkr',
    name: 'Interactive Brokers',
    description: 'Support a venir',
    available: false,
  },
]

type Step = 'select' | 'credentials'

export function AddBrokerDrawer({ isOpen, onClose }: AddBrokerDrawerProps) {
  const [step, setStep] = useState<Step>('select')
  const [selectedBroker, setSelectedBroker] = useState<string | null>(null)
  const [appKey, setAppKey] = useState('')
  const [appSecret, setAppSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const saxoInit = useSaxoInit()

  const handleSelectBroker = (brokerId: string) => {
    if (brokerId === 'saxo') {
      setSelectedBroker('saxo')
      setStep('credentials')
      setError(null)
    }
  }

  const handleBack = () => {
    setStep('select')
    setSelectedBroker(null)
    setAppKey('')
    setAppSecret('')
    setShowSecret(false)
    setError(null)
  }

  const handleClose = () => {
    handleBack()
    onClose()
  }

  const handleSubmitCredentials = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!appKey.trim() || !appSecret.trim()) {
      setError('Veuillez remplir tous les champs')
      return
    }

    try {
      const result = await saxoInit.mutateAsync({
        app_key: appKey.trim(),
        app_secret: appSecret.trim(),
      })
      // Store connection ID and state for verification on callback
      sessionStorage.setItem('saxo_oauth_state', result.state)
      sessionStorage.setItem('saxo_connection_id', String(result.connection_id))
      // Redirect to Saxo OAuth
      window.location.href = result.auth_url
    } catch (err) {
      const axiosError = err as { response?: { data?: { detail?: string } } }
      const errorMessage = axiosError.response?.data?.detail || 'Erreur lors de l\'initialisation de la connexion'
      setError(errorMessage)
    }
  }

  return (
    <Drawer isOpen={isOpen} onClose={handleClose} title="Ajouter une connexion">
      {step === 'select' && (
        <div className="p-6 space-y-6">
          <p className="text-sm text-muted-foreground">
            Selectionnez un courtier pour connecter votre compte et synchroniser
            automatiquement vos transactions.
          </p>

          {error && (
            <div className="p-3 bg-negative-muted/20 border border-negative/20 rounded-lg">
              <p className="text-sm text-negative">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            {AVAILABLE_BROKERS.map((broker) => (
              <button
                key={broker.id}
                onClick={() => broker.available && handleSelectBroker(broker.id)}
                disabled={!broker.available}
                className={`
                  w-full flex items-start gap-4 p-4 border rounded-xl text-left transition-all
                  ${
                    broker.available
                      ? 'border-border hover:border-primary/50 hover:bg-muted/30 cursor-pointer'
                      : 'border-border/50 opacity-50 cursor-not-allowed'
                  }
                `}
              >
                <div className="w-12 h-12 rounded-lg bg-primary-muted flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-foreground">{broker.name}</h3>
                    {broker.available && (
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {broker.description}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground">
              En connectant votre compte, vous autorisez FinTrack a acceder a vos
              donnees de transactions en lecture seule. Vos identifiants ne sont
              jamais stockes.
            </p>
          </div>
        </div>
      )}

      {step === 'credentials' && selectedBroker === 'saxo' && (
        <form onSubmit={handleSubmitCredentials} className="p-6 space-y-6">
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </button>

          <div>
            <h3 className="font-medium text-foreground mb-2">Identifiants Saxo OpenAPI</h3>
            <p className="text-sm text-muted-foreground">
              Entrez les identifiants de votre application Saxo OpenAPI.
              Vous pouvez les obtenir sur le{' '}
              <a
                href="https://www.developer.saxo/openapi/appmanagement"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                portail developpeur Saxo
              </a>.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-negative-muted/20 border border-negative/20 rounded-lg">
              <p className="text-sm text-negative">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="appKey" className="block text-sm font-medium text-foreground mb-1.5">
                App Key (Client ID)
              </label>
              <input
                id="appKey"
                type="text"
                value={appKey}
                onChange={(e) => setAppKey(e.target.value)}
                placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                autoComplete="off"
              />
            </div>

            <div>
              <label htmlFor="appSecret" className="block text-sm font-medium text-foreground mb-1.5">
                App Secret (Client Secret)
              </label>
              <div className="relative">
                <input
                  id="appSecret"
                  type={showSecret ? 'text' : 'password'}
                  value={appSecret}
                  onChange={(e) => setAppSecret(e.target.value)}
                  placeholder="••••••••••••••••••••••••••••••••"
                  className="w-full px-3 py-2 pr-10 bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                  autoComplete="off"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border space-y-4">
            <p className="text-xs text-muted-foreground">
              Vos identifiants sont chiffres et stockes de maniere securisee.
              Ils ne seront utilises que pour acceder a votre compte Saxo Bank.
            </p>

            <button
              type="submit"
              disabled={saxoInit.isPending || !appKey.trim() || !appSecret.trim()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saxoInit.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connexion en cours...
                </>
              ) : (
                <>
                  Continuer vers Saxo Bank
                  <ExternalLink className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Drawer>
  )
}
