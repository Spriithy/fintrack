'use client'

import { useEffect, useState, useRef } from 'react'
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'
import { useSaxoCallback } from '@/hooks/useBrokerConnections'

export const Route = createFileRoute(
  '/_authenticated/settings/broker/saxo/callback'
)({
  component: SaxoCallbackRoute,
  validateSearch: (search: Record<string, unknown>) => ({
    code: (search.code as string) || undefined,
    state: (search.state as string) || undefined,
    error: (search.error as string) || undefined,
  }),
})

function SaxoCallbackRoute() {
  const navigate = useNavigate()
  const { code, state, error } = useSearch({
    from: '/_authenticated/settings/broker/saxo/callback',
  })
  const callback = useSaxoCallback()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const hasCalledRef = useRef(false)

  useEffect(() => {
    // Prevent double-calling in StrictMode
    if (hasCalledRef.current) return
    hasCalledRef.current = true

    if (error) {
      setStatus('error')
      setErrorMessage('Autorisation refusee par Saxo Bank')
      return
    }

    // Retrieve connection ID from sessionStorage or extract from state
    let connectionId: number | null = null
    const connectionIdStr = sessionStorage.getItem('saxo_connection_id')
    if (connectionIdStr) {
      connectionId = parseInt(connectionIdStr, 10)
    } else if (state && state.startsWith('conn_')) {
      // Extract connection ID from state: "conn_{id}_{random}"
      const match = state.match(/^conn_(\d+)_/)
      if (match) {
        connectionId = parseInt(match[1], 10)
      }
    }

    if (code && state && connectionId) {
      // Clear sessionStorage
      sessionStorage.removeItem('saxo_oauth_state')
      sessionStorage.removeItem('saxo_connection_id')

      callback.mutate(
        { code, state, connectionId },
        {
          onSuccess: (result) => {
            setStatus('success')
            // Redirect to account selection page after a short delay
            setTimeout(() => {
              navigate({
                to: '/settings/broker/$connectionId/accounts',
                params: { connectionId: String(result.id) },
              })
            }, 1500)
          },
          onError: (err) => {
            setStatus('error')
            const message =
              err instanceof Error ? err.message : 'Echec de la connexion'
            // Try to extract error detail from axios error response
            const axiosError = err as { response?: { data?: { detail?: string } } }
            setErrorMessage(axiosError.response?.data?.detail || message)
          },
        }
      )
    } else if (!code && !error) {
      setStatus('error')
      setErrorMessage('Parametres manquants dans la reponse OAuth')
    } else if (!connectionId) {
      setStatus('error')
      setErrorMessage('ID de connexion non trouve. Veuillez recommencer le processus de connexion.')
    }
  }, [code, state, error, callback, navigate])

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center max-w-md px-6">
        {status === 'loading' && (
          <>
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
            <h2 className="text-lg font-semibold text-foreground mb-2">
              Connexion en cours...
            </h2>
            <p className="text-muted-foreground">
              Veuillez patienter pendant que nous connectons votre compte Saxo Bank.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 rounded-full bg-positive-muted flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-positive" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-2">
              Connexion reussie
            </h2>
            <p className="text-muted-foreground">
              Votre compte Saxo Bank a ete connecte avec succes.
              Selection des comptes a importer...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 rounded-full bg-negative-muted flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-negative" />
            </div>
            <h2 className="text-lg font-semibold text-foreground mb-2">
              Echec de la connexion
            </h2>
            <p className="text-muted-foreground mb-6">{errorMessage}</p>
            <button
              onClick={() => navigate({ to: '/settings' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors"
            >
              Retour aux parametres
            </button>
          </>
        )}
      </div>
    </div>
  )
}
