import { useState } from 'react'
import { Button } from 'react-aria-components'
import { Plus, Briefcase, TrendingUp, ArrowRight } from 'lucide-react'
import { usePortfolios, useDeletePortfolio } from '@/hooks/usePortfolios'
import { PortfolioModal } from './PortfolioModal'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { PortfolioCard } from './PortfolioCard'
import { PortfolioDetail } from './PortfolioDetail'
import { BulkTransactionEntry } from './BulkTransactionEntry'
import type { Portfolio } from '@/types'

export function PortfoliosPage() {
  const { data: portfolios, isLoading, error } = usePortfolios()
  const deletePortfolio = useDeletePortfolio()

  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio | null>(null)
  const [showBulkEntry, setShowBulkEntry] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(null)
  const [deletingPortfolio, setDeletingPortfolio] = useState<Portfolio | null>(null)

  const handleCreate = () => {
    setEditingPortfolio(null)
    setIsModalOpen(true)
  }

  const handleSelect = (portfolio: Portfolio) => {
    setSelectedPortfolio(portfolio)
  }

  const handleEdit = (portfolio: Portfolio) => {
    setEditingPortfolio(portfolio)
    setIsModalOpen(true)
  }

  const handleDelete = (portfolio: Portfolio) => {
    setDeletingPortfolio(portfolio)
  }

  const confirmDelete = async () => {
    if (deletingPortfolio) {
      await deletePortfolio.mutateAsync(deletingPortfolio.id)
      setDeletingPortfolio(null)
      if (selectedPortfolio?.id === deletingPortfolio.id) {
        setSelectedPortfolio(null)
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 animate-fade-in">
        <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
          <Briefcase className="w-6 h-6 text-muted-foreground animate-pulse" />
        </div>
        <p className="text-muted-foreground text-sm">Chargement de vos portefeuilles...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 animate-fade-in">
        <div className="w-12 h-12 rounded-xl bg-negative-muted flex items-center justify-center">
          <Briefcase className="w-6 h-6 text-negative" />
        </div>
        <p className="text-negative">Erreur lors du chargement des portefeuilles</p>
      </div>
    )
  }

  if (selectedPortfolio) {
    if (showBulkEntry) {
      return (
        <BulkTransactionEntry
          portfolio={selectedPortfolio}
          onBack={() => setShowBulkEntry(false)}
          onSuccess={() => setShowBulkEntry(false)}
        />
      )
    }

    return (
      <>
        <PortfolioDetail
          portfolio={selectedPortfolio}
          onBack={() => setSelectedPortfolio(null)}
          onEdit={() => handleEdit(selectedPortfolio)}
          onDelete={() => handleDelete(selectedPortfolio)}
          onBulkEntry={() => setShowBulkEntry(true)}
        />

        <PortfolioModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          portfolio={editingPortfolio}
        />

        <DeleteConfirmDialog
          isOpen={!!deletingPortfolio}
          onClose={() => setDeletingPortfolio(null)}
          onConfirm={confirmDelete}
          title="Supprimer le portefeuille"
          message={`Êtes-vous sûr de vouloir supprimer le portefeuille "${deletingPortfolio?.name}" ? Cette action est irréversible et supprimera également toutes les opérations associées.`}
          isLoading={deletePortfolio.isPending}
        />
      </>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-1">
          <p className="text-sm font-medium text-accent uppercase tracking-wider">Vue d'ensemble</p>
          <h1 className="font-display text-4xl text-foreground">
            Mes Portefeuilles
          </h1>
          <p className="text-muted-foreground mt-2">
            {portfolios?.length === 0
              ? 'Commencez par créer votre premier portefeuille'
              : `${portfolios?.length} portefeuille${(portfolios?.length ?? 0) > 1 ? 's' : ''} actif${(portfolios?.length ?? 0) > 1 ? 's' : ''}`
            }
          </p>
        </div>
        <Button
          onPress={handleCreate}
          className="inline-flex items-center gap-2 px-5 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-all pressed:scale-[0.98] shadow-sm group"
        >
          <Plus className="w-5 h-5" />
          <span>Nouveau portefeuille</span>
          <ArrowRight className="w-4 h-4 opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all" />
        </Button>
      </div>

      {/* Portfolio Grid or Empty State */}
      {portfolios?.length === 0 ? (
        <div className="empty-state rounded-xl p-12 text-center animate-fade-in-up">
          <div className="max-w-md mx-auto space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-accent-muted mx-auto flex items-center justify-center">
              <TrendingUp className="w-8 h-8 text-accent" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-2xl text-foreground">
                Bienvenue dans votre espace
              </h2>
              <p className="text-muted-foreground">
                Créez votre premier portefeuille pour commencer à suivre vos investissements.
                Vous pourrez y ajouter vos opérations et visualiser vos performances.
              </p>
            </div>
            <Button
              onPress={handleCreate}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-all pressed:scale-[0.98] group"
            >
              <Plus className="w-5 h-5" />
              <span>Créer mon premier portefeuille</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {portfolios?.map((portfolio, index) => (
            <div
              key={portfolio.id}
              className="animate-fade-in-up opacity-0"
              style={{ animationDelay: `${index * 0.05}s`, animationFillMode: 'forwards' }}
            >
              <PortfolioCard
                portfolio={portfolio}
                onClick={() => handleSelect(portfolio)}
                onEdit={() => handleEdit(portfolio)}
                onDelete={() => handleDelete(portfolio)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      <PortfolioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        portfolio={editingPortfolio}
      />

      <DeleteConfirmDialog
        isOpen={!!deletingPortfolio}
        onClose={() => setDeletingPortfolio(null)}
        onConfirm={confirmDelete}
        title="Supprimer le portefeuille"
        message={`Êtes-vous sûr de vouloir supprimer le portefeuille "${deletingPortfolio?.name}" ? Cette action est irréversible et supprimera également toutes les opérations associées.`}
        isLoading={deletePortfolio.isPending}
      />
    </div>
  )
}
