import { useState } from 'react'
import {
  Button,
  Form,
  TextField,
  Label,
  Input,
  Text,
} from 'react-aria-components'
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
      const errorMessage = axiosError.response?.data?.detail ?? 'Erreur lors de l\'initialisation de la connexion'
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
              <Button
                key={broker.id}
                onPress={() => broker.available && handleSelectBroker(broker.id)}
                isDisabled={!broker.available}
                className="w-full flex items-start gap-4 p-4 border rounded-xl text-left transition-all border-border hover:border-primary/50 hover:bg-muted/30 data-[disabled]:border-border/50 data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50"
              >
                <div className="w-12 h-12 rounded-lg bg-primary-muted flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{broker.name}</span>
                    {broker.available && (
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {broker.description}
                  </p>
                </div>
              </Button>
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
        <Form
          onSubmit={(e) => {
            e.preventDefault()
            void handleSubmitCredentials(e)
          }}
          className="p-6 space-y-6"
        >
          <Button
            onPress={handleBack}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50 rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>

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
            <TextField className="space-y-1.5">
              <Label className="text-sm font-medium text-foreground">
                App Key (Client ID)
              </Label>
              <Input
                value={appKey}
                onChange={(e) => setAppKey(e.target.value)}
                placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                autoComplete="off"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
              />
            </TextField>

            <TextField className="space-y-1.5">
              <Label className="text-sm font-medium text-foreground">
                App Secret (Client Secret)
              </Label>
              <div className="relative">
                <Input
                  type={showSecret ? 'text' : 'password'}
                  value={appSecret}
                  onChange={(e) => setAppSecret(e.target.value)}
                  placeholder="••••••••••••••••••••••••••••••••"
                  autoComplete="off"
                  className="w-full px-3 py-2 pr-10 bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                />
                <Button
                  onPress={() => setShowSecret(!showSecret)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50 rounded"
                  aria-label={showSecret ? 'Masquer le secret' : 'Afficher le secret'}
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
              <Text slot="description" className="text-xs text-muted-foreground">
                Vos identifiants sont chiffres et stockes de maniere securisee.
              </Text>
            </TextField>
          </div>

          <div className="pt-4 border-t border-border">
            <Button
              type="submit"
              isDisabled={saxoInit.isPending || !appKey.trim() || !appSecret.trim()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors font-medium data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50 data-[focus-visible]:ring-offset-2"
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
            </Button>
          </div>
        </Form>
      )}
    </Drawer>
  )
}
