import { useState } from 'react'
import { Tabs, TabList, Tab, TabPanel } from 'react-aria-components'
import { BarChart3, Receipt, Briefcase } from 'lucide-react'
import { usePortfolio, useDeletePortfolio } from '@/hooks/usePortfolios'
import { usePortfolioSummary } from '@/hooks/usePortfolioSummary'
import { PortfolioHeader } from './PortfolioHeader'
import { PortfolioOverview } from './PortfolioOverview'
import { TransactionsTable } from './TransactionsTable'
import { PortfolioModal } from './PortfolioModal'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import { BulkTransactionEntry } from './BulkTransactionEntry'

interface PortfolioDetailProps {
  portfolioId: number
  onBack: () => void
}

export function PortfolioDetail({ portfolioId, onBack }: PortfolioDetailProps) {
  const { data: portfolio, isLoading, error } = usePortfolio(portfolioId)
  const { data: summary } = usePortfolioSummary(portfolioId)
  const deletePortfolio = useDeletePortfolio()

  const [showBulkEntry, setShowBulkEntry] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  const handleEdit = () => {
    setIsModalOpen(true)
  }

  const handleDelete = () => {
    setShowDeleteDialog(true)
  }

  const confirmDelete = async () => {
    await deletePortfolio.mutateAsync(portfolioId)
    setShowDeleteDialog(false)
    onBack()
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 animate-fade-in">
        <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
          <Briefcase className="w-6 h-6 text-muted-foreground animate-pulse" />
        </div>
        <p className="text-muted-foreground text-sm">Chargement du portefeuille...</p>
      </div>
    )
  }

  if (error || !portfolio) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4 animate-fade-in">
        <div className="w-12 h-12 rounded-xl bg-negative-muted flex items-center justify-center">
          <Briefcase className="w-6 h-6 text-negative" />
        </div>
        <p className="text-negative">Erreur lors du chargement du portefeuille</p>
      </div>
    )
  }

  if (showBulkEntry) {
    return (
      <BulkTransactionEntry
        portfolio={portfolio}
        onBack={() => setShowBulkEntry(false)}
        onSuccess={() => setShowBulkEntry(false)}
      />
    )
  }

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        {/* Portfolio Header */}
        <PortfolioHeader
          portfolio={portfolio}
          summary={summary}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onBulkEntry={() => setShowBulkEntry(true)}
        />

        {/* Tabs */}
        <Tabs defaultSelectedKey="overview">
          <TabList className="flex gap-1 border-b border-border">
            <Tab
              id="overview"
              className={({ isSelected }) =>
                `flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px outline-none
                 ${isSelected
                   ? 'text-primary border-primary'
                   : 'text-muted-foreground border-transparent hover:text-foreground hover:border-border'
                 }`
              }
            >
              <BarChart3 className="w-4 h-4" />
              Aperçu
            </Tab>
            <Tab
              id="operations"
              className={({ isSelected }) =>
                `flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px outline-none
                 ${isSelected
                   ? 'text-primary border-primary'
                   : 'text-muted-foreground border-transparent hover:text-foreground hover:border-border'
                 }`
              }
            >
              <Receipt className="w-4 h-4" />
              Opérations
            </Tab>
          </TabList>

          <TabPanel id="overview" className="pt-6 outline-none">
            <PortfolioOverview
              portfolioId={portfolio.id}
              currency={portfolio.currency}
              hideSummaryCards
            />
          </TabPanel>

          <TabPanel id="operations" className="pt-6 outline-none">
            <TransactionsTable portfolioId={portfolio.id} currency={portfolio.currency} />
          </TabPanel>
        </Tabs>
      </div>

      <PortfolioModal
        key={portfolio.id}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        portfolio={portfolio}
      />

      <DeleteConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={confirmDelete}
        title="Supprimer le portefeuille"
        message={`Êtes-vous sûr de vouloir supprimer le portefeuille "${portfolio.name}" ? Cette action est irréversible et supprimera également toutes les opérations associées.`}
        isLoading={deletePortfolio.isPending}
      />
    </>
  )
}
