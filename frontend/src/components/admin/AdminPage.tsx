import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Database, Trash2, AlertTriangle, RefreshCw, Palette, Check } from 'lucide-react'
import { PageHeader } from '@/components/layout'
import { useAccentColor, ACCENT_COLORS } from '@/hooks/useAccentColor'
import api from '@/lib/api'

interface DatabaseStats {
  users: number
  portfolios: number
  assets: number
  asset_events: number
  transactions: number
}

interface CleanupResult {
  deleted_transactions: number
  deleted_asset_events: number
  deleted_assets: number
  deleted_portfolios: number
}

export function AdminPage() {
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const queryClient = useQueryClient()
  const { selectedColor, setSelectedColor } = useAccentColor()

  const { data: stats, isLoading, refetch } = useQuery<DatabaseStats>({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const response = await api.get<DatabaseStats>('/admin/stats')
      return response.data
    },
  })

  const cleanupMutation = useMutation<CleanupResult>({
    mutationFn: async () => {
      const response = await api.delete<CleanupResult>('/admin/cleanup')
      return response.data
    },
    onSuccess: (data) => {
      // Invalidate all queries to refresh data
      void queryClient.invalidateQueries()
      setShowConfirm(false)
      setConfirmText('')
      alert(
        `Nettoyage terminé:\n` +
        `- ${data.deleted_transactions} transactions supprimées\n` +
        `- ${data.deleted_asset_events} événements supprimés\n` +
        `- ${data.deleted_assets} actifs supprimés\n` +
        `- ${data.deleted_portfolios} portefeuilles supprimés`
      )
    },
    onError: (error) => {
      alert('Erreur lors du nettoyage: ' + (error).message)
    },
  })

  const handleCleanup = () => {
    if (confirmText === 'SUPPRIMER') {
      cleanupMutation.mutate()
    }
  }

  const statItems = [
    { label: 'Utilisateurs', value: stats?.users ?? 0, icon: '👤', protected: true },
    { label: 'Portefeuilles', value: stats?.portfolios ?? 0, icon: '💼' },
    { label: 'Actifs', value: stats?.assets ?? 0, icon: '📈' },
    { label: 'Transactions', value: stats?.transactions ?? 0, icon: '💱' },
    { label: 'Événements', value: stats?.asset_events ?? 0, icon: '📅' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Administration"
        subtitle="Gestion de la base de données"
      />

      {/* Database Stats */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-muted flex items-center justify-center">
              <Database className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Statistiques</h2>
              <p className="text-sm text-muted-foreground">État actuel de la base de données</p>
            </div>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isLoading}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            title="Actualiser"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {statItems.map((item) => (
            <div
              key={item.label}
              className={`p-4 rounded-lg border ${
                item.protected
                  ? 'bg-positive-muted/30 border-positive/20'
                  : 'bg-muted/50 border-border'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">{item.icon}</span>
                <span className="text-xs text-muted-foreground uppercase tracking-wide">
                  {item.label}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-foreground tabular-nums">
                  {isLoading ? '—' : item.value.toLocaleString('fr-FR')}
                </span>
                {item.protected && (
                  <span className="text-[10px] text-positive font-medium uppercase">
                    Protégé
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Appearance Settings */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-primary-muted flex items-center justify-center">
            <Palette className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">Apparence</h2>
            <p className="text-sm text-muted-foreground">Personnalisation de l'interface</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-3">
            Couleur d'accent
          </label>
          <div className="flex flex-wrap gap-3">
            {ACCENT_COLORS.map((color) => (
              <button
                key={color.value}
                onClick={() => setSelectedColor(color.value)}
                className={`
                  relative w-12 h-12 rounded-xl transition-all duration-200
                  ${selectedColor === color.value
                    ? 'ring-2 ring-offset-2 ring-offset-surface ring-foreground/30 scale-105'
                    : 'hover:scale-105'
                  }
                `}
                style={{ backgroundColor: color.value }}
                title={color.name}
              >
                {selectedColor === color.value && (
                  <Check className="w-5 h-5 text-white absolute inset-0 m-auto drop-shadow-md" />
                )}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            La couleur sélectionnée est appliquée à l'ensemble de l'interface.
          </p>
        </div>
      </div>

      {/* Cleanup Section */}
      <div className="bg-surface border border-negative/30 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-negative-muted flex items-center justify-center">
            <Trash2 className="w-5 h-5 text-negative" />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">Zone dangereuse</h2>
            <p className="text-sm text-muted-foreground">Actions irréversibles</p>
          </div>
        </div>

        <div className="bg-negative-muted/20 border border-negative/20 rounded-lg p-4 mb-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-negative flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="text-foreground font-medium mb-1">
                Nettoyer la base de données
              </p>
              <p className="text-muted-foreground">
                Cette action supprimera toutes les données sauf les utilisateurs :
                portefeuilles, actifs, transactions et événements.
                Cette action est irréversible.
              </p>
            </div>
          </div>
        </div>

        {!showConfirm ? (
          <button
            onClick={() => setShowConfirm(true)}
            className="px-4 py-2 bg-negative text-white rounded-lg hover:bg-negative/90 transition-colors font-medium text-sm"
          >
            Nettoyer la base de données
          </button>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Tapez <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-negative">SUPPRIMER</span> pour confirmer
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="w-full max-w-xs px-3 py-2 bg-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-negative/50"
                placeholder="SUPPRIMER"
                autoFocus
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCleanup}
                disabled={confirmText !== 'SUPPRIMER' || cleanupMutation.isPending}
                className="px-4 py-2 bg-negative text-white rounded-lg hover:bg-negative/90 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {cleanupMutation.isPending ? 'Suppression...' : 'Confirmer la suppression'}
              </button>
              <button
                onClick={() => {
                  setShowConfirm(false)
                  setConfirmText('')
                }}
                className="px-4 py-2 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium text-sm"
              >
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
