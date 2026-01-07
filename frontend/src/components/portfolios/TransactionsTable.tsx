import { Button } from 'react-aria-components'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { useTransactions, useDeleteTransaction } from '@/hooks/useTransactions'
import { TRANSACTION_TYPES, type Transaction } from '@/types'
import { formatDate, formatCurrency } from '@/lib/utils'
import { useState } from 'react'
import { TransactionModal } from './TransactionModal'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'

interface TransactionsTableProps {
  portfolioId: number
  currency: string
}

export function TransactionsTable({ portfolioId, currency }: TransactionsTableProps) {
  const { data: transactions, isLoading, error } = useTransactions({ portfolio_id: portfolioId })
  const deleteTransaction = useDeleteTransaction()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null)

  const handleCreate = () => {
    setEditingTransaction(null)
    setIsModalOpen(true)
  }

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setIsModalOpen(true)
  }

  const handleDelete = (transaction: Transaction) => {
    setDeletingTransaction(transaction)
  }

  const confirmDelete = async () => {
    if (deletingTransaction) {
      await deleteTransaction.mutateAsync({ id: deletingTransaction.id, portfolioId })
      setDeletingTransaction(null)
    }
  }

  const getTypeLabel = (type: string) => {
    return TRANSACTION_TYPES.find(t => t.value === type)?.label ?? type
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'DEPOSIT':
      case 'DIVIDEND':
      case 'INTEREST':
        return 'text-green-600'
      case 'WITHDRAWAL':
      case 'FEE':
        return 'text-red-600'
      case 'BUY':
        return 'text-blue-600'
      case 'SELL':
        return 'text-orange-600'
      default:
        return ''
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <p className="text-muted-foreground">Chargement des opérations...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-32">
        <p className="text-destructive">Erreur lors du chargement des opérations</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Opérations</h2>
        <Button
          onPress={handleCreate}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors pressed:bg-primary/80"
        >
          <Plus className="w-4 h-4" />
          Nouvelle opération
        </Button>
      </div>

      {transactions?.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-border rounded-lg">
          <p className="text-muted-foreground mb-4">Aucune opération pour le moment</p>
          <Button
            onPress={handleCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajouter ma première opération
          </Button>
        </div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-secondary/50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Date</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Type</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-muted-foreground">Actif</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">Qté</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">Prix</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">Montant</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-muted-foreground">Frais</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions?.map((tx) => (
                <tr key={tx.id} className="hover:bg-secondary/30 transition-colors">
                  <td className="px-4 py-3 text-sm">{formatDate(tx.execution_date)}</td>
                  <td className={`px-4 py-3 text-sm font-medium ${getTypeColor(tx.type)}`}>
                    {getTypeLabel(tx.type)}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {tx.asset ? (
                      <span className="font-medium">{tx.asset.symbol}</span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-right">
                    {tx.quantity ? Number(tx.quantity).toLocaleString('fr-FR') : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-right">
                    {tx.price ? formatCurrency(Number(tx.price), tx.currency) : '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium">
                    {formatCurrency(Number(tx.amount), tx.currency)}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-muted-foreground">
                    {Number(tx.fees) > 0 ? formatCurrency(Number(tx.fees), tx.currency) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <Button
                        onPress={() => handleEdit(tx)}
                        className="p-1.5 hover:bg-secondary rounded transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        onPress={() => handleDelete(tx)}
                        className="p-1.5 text-destructive hover:bg-destructive/10 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        portfolioId={portfolioId}
        currency={currency}
        transaction={editingTransaction}
      />

      <DeleteConfirmDialog
        isOpen={!!deletingTransaction}
        onClose={() => setDeletingTransaction(null)}
        onConfirm={confirmDelete}
        title="Supprimer l'opération"
        message="Êtes-vous sûr de vouloir supprimer cette opération ? Cette action est irréversible."
        isLoading={deleteTransaction.isPending}
      />
    </div>
  )
}
