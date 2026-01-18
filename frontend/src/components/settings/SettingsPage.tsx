import { useState } from 'react'
import { Building2, Plus, RefreshCw, AlertCircle } from 'lucide-react'
import { PageHeader } from '@/components/layout'
import {
  useBrokerConnections,
  useDeleteBrokerConnection,
} from '@/hooks/useBrokerConnections'
import { AddBrokerDrawer } from './AddBrokerDrawer'
import { BrokerConnectionCard } from './BrokerConnectionCard'

export function SettingsPage() {
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false)
  const { data: connections, isLoading, error } = useBrokerConnections()
  const deleteConnection = useDeleteBrokerConnection()

  const handleDelete = (connectionId: number) => {
    if (window.confirm('Etes-vous sur de vouloir supprimer cette connexion ?')) {
      deleteConnection.mutate(connectionId)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Parametres"
        subtitle="Gerez vos connexions courtiers et preferences"
      />

      {/* Broker Connections Section */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-muted flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Connexions Courtiers</h2>
              <p className="text-sm text-muted-foreground">
                Connectez vos comptes pour synchroniser automatiquement vos transactions
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsAddDrawerOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm"
          >
            <Plus className="w-4 h-4" />
            Ajouter
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
            Chargement...
          </div>
        ) : error ? (
          <div className="flex items-center gap-3 p-4 bg-negative-muted/20 border border-negative/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-negative flex-shrink-0" />
            <p className="text-sm text-foreground">
              Erreur lors du chargement des connexions
            </p>
          </div>
        ) : connections?.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-medium text-foreground mb-2">
              Aucune connexion configuree
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Connectez un courtier pour synchroniser vos transactions automatiquement
            </p>
            <button
              onClick={() => setIsAddDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover transition-colors font-medium text-sm"
            >
              <Plus className="w-4 h-4" />
              Ajouter une connexion
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {connections?.map((connection) => (
              <BrokerConnectionCard
                key={connection.id}
                connection={connection}
                onDelete={() => handleDelete(connection.id)}
              />
            ))}
          </div>
        )}
      </div>

      <AddBrokerDrawer
        isOpen={isAddDrawerOpen}
        onClose={() => setIsAddDrawerOpen(false)}
      />
    </div>
  )
}
