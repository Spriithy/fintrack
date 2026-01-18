'use client'

import { useEffect, useRef, useMemo } from 'react'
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
  const { code, state, error: oauthError } = useSearch({
    from: '/_authenticated/settings/broker/saxo/callback',
  })
  const callback = useSaxoCallback()
  const hasCalledRef = useRef(false)

  const validationResult = useMemo(() => {
    if (oauthError) {
      return { valid: false, error: 'Autorisation refusee par Saxo Bank' }
    }

    let connectionId: number | null = null
    const connectionIdStr = sessionStorage.getItem('saxo_connection_id')
    if (connectionIdStr) {
      connectionId = parseInt(connectionIdStr, 10)
      if (Number.isNaN(connectionId)) {
        connectionId = null
      }
    }
    if (!connectionId && state?.startsWith('conn_')) {
      const match = /^conn_(\d+)_/.exec(state)
      if (match) {
        connectionId = parseInt(match[1], 10)
      }
    }

    if (!code) {
      return { valid: false, error: 'Code d\'autorisation manquant dans la reponse OAuth' }
    }

    if (!state) {
      return { valid: false, error: 'Parametre de securite manquant dans la reponse OAuth' }
    }

    if (!connectionId) {
      return { valid: false, error: 'ID de connexion non trouve. Veuillez recommencer le processus de connexion.' }
    }

    return { valid: true, code, state, connectionId }
  }, [code, state, oauthError])

  useEffect(() => {
    if (hasCalledRef.current) return
    if (!validationResult.valid) return

    hasCalledRef.current = true

    sessionStorage.removeItem('saxo_oauth_state')
    sessionStorage.removeItem('saxo_connection_id')

    if (!validationResult.code || !validationResult.state || !validationResult.connectionId) return

    callback.mutate(
      {
        code: validationResult.code,
        state: validationResult.state,
        connectionId: validationResult.connectionId,
      },
      {
        onSuccess: (result) => {
          setTimeout(() => {
            void navigate({
              to: '/settings/broker/$connectionId/accounts',
              params: { connectionId: String(result.id) },
            })
          }, 1500)
        },
      }
    )
  }, [validationResult, callback, navigate])

  const getErrorMessage = () => {
    if (!validationResult.valid) return validationResult.error
    if (callback.error) {
      const axiosError = callback.error as { response?: { data?: { detail?: string } } }
      return axiosError.response?.data?.detail ?? callback.error.message
    }
    return null
  }

  const status = !validationResult.valid || callback.isError
    ? 'error'
    : callback.isSuccess
    ? 'success'
    : 'loading'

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
            <p className="text-muted-foreground mb-6">{getErrorMessage()}</p>
            <button
              onClick={() => void navigate({ to: '/settings' })}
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
