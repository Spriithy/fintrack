import { useMemo, useState } from 'react'
import { Button } from 'react-aria-components'
import { createColumnHelper } from '@tanstack/react-table'
import { Pencil, Trash2, Plus, Receipt } from 'lucide-react'
import { DataTable } from '@/components/tables'
import { useTransactions, useDeleteTransaction } from '@/hooks/useTransactions'
import { TRANSACTION_TYPES, type Transaction } from '@/types'
import { formatDate, formatCurrencyCode } from '@/lib/utils'
import { TransactionModal } from './TransactionModal'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'

interface TransactionsTableProps {
  portfolioId: number
  currency: string
}

const columnHelper = createColumnHelper<Transaction>()

/**
 * Format quantity with fixed 2 decimals, dimmed decimal part
 */
function formatQuantityAligned(value: number | string): { integer: string; decimal: string } {
  const num = typeof value === 'string' ? parseFloat(value) : value
  const formatted = num.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const parts = formatted.split(',')
  return {
    integer: parts[0],
    decimal: parts[1] || '00',
  }
}

const TYPE_STYLES: Record<string, string> = {
  DEPOSIT: 'bg-positive/15 text-positive',
  DIVIDEND: 'bg-positive/15 text-positive',
  INTEREST: 'bg-positive/15 text-positive',
  WITHDRAWAL: 'bg-negative/15 text-negative',
  FEE: 'bg-negative/15 text-negative',
  BUY: 'bg-accent/15 text-accent',
  SELL: 'bg-primary/15 text-primary',
  FOREX: 'bg-muted text-muted-foreground',
}

export function TransactionsTable({ portfolioId, currency }: TransactionsTableProps) {
  const { data: transactions, isLoading, error } = useTransactions({ portfolio_id: portfolioId })
  const deleteTransaction = useDeleteTransaction()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null)
  const [showForex, setShowForex] = useState(false)

  const forexCount = useMemo(() => {
    if (!transactions) return 0
    return transactions.filter((t) => t.type === 'FOREX').length
  }, [transactions])

  const columnFilters = useMemo(() => {
    if (showForex) return []
    return [{ id: 'type', value: 'FOREX' }]
  }, [showForex])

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
    return TRANSACTION_TYPES.find((t) => t.value === type)?.label ?? type
  }

  const columns = useMemo(
    () => [
      columnHelper.accessor('execution_date', {
        header: 'Date',
        cell: (info) => (
          <span className="tabular-nums text-foreground">{formatDate(info.getValue())}</span>
        ),
      }),
      columnHelper.accessor('type', {
        header: 'Type',
        cell: (info) => {
          const type = info.getValue()
          const styleClass = TYPE_STYLES[type] || 'bg-muted text-muted-foreground'
          return (
            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${styleClass}`}>
              {getTypeLabel(type)}
            </span>
          )
        },
        filterFn: (row, columnId, filterValue) => {
          const value = row.getValue(columnId) as string
          if (Array.isArray(filterValue)) {
            return !filterValue.includes(value)
          }
          return value !== filterValue
        },
      }),
      columnHelper.accessor('asset', {
        header: 'Actif',
        cell: (info) => {
          const asset = info.getValue()
          return asset ? (
            <span className="font-medium text-foreground">{asset.symbol}</span>
          ) : (
            <span className="text-muted-foreground">-</span>
          )
        },
      }),
      columnHelper.accessor('quantity', {
        header: 'Qté',
        cell: (info) => {
          const qty = info.getValue()
          if (!qty) {
            return <div className="text-right tabular-nums text-muted-foreground">-</div>
          }
          const { integer, decimal } = formatQuantityAligned(Number(qty))
          return (
            <div className="text-right tabular-nums text-foreground">
              {integer}
              <span className="text-muted-foreground">,{decimal}</span>
            </div>
          )
        },
      }),
      columnHelper.accessor('price', {
        header: 'Prix',
        cell: (info) => {
          const price = info.getValue()
          const tx = info.row.original
          return (
            <div className="text-right tabular-nums text-muted-foreground">
              {price ? formatCurrencyCode(Number(price), tx.currency) : '-'}
            </div>
          )
        },
      }),
      columnHelper.accessor('amount', {
        header: 'Montant',
        cell: (info) => {
          const tx = info.row.original
          return (
            <div className="text-right tabular-nums font-medium text-foreground">
              {formatCurrencyCode(Number(info.getValue()), tx.currency)}
            </div>
          )
        },
      }),
      columnHelper.accessor('fees', {
        header: 'Frais',
        cell: (info) => {
          const fees = Number(info.getValue())
          return (
            <div className="text-right tabular-nums text-muted-foreground">
              {fees > 0 ? formatCurrencyCode(fees, currency) : '-'}
            </div>
          )
        },
      }),
      columnHelper.accessor('taxes', {
        header: 'Taxes',
        cell: (info) => {
          const taxes = Number(info.getValue())
          const tx = info.row.original
          return (
            <div className="text-right tabular-nums text-muted-foreground">
              {taxes > 0 ? formatCurrencyCode(taxes, tx.currency) : '-'}
            </div>
          )
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: '',
        size: 80,
        cell: (info) => {
          const tx = info.row.original
          return (
            <div className="flex gap-1 justify-end">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleEdit(tx)
                }}
                className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleDelete(tx)
                }}
                className="p-1.5 text-muted-foreground hover:text-negative hover:bg-negative/10 rounded transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        },
      }),
    ],
    [currency]
  )

  if (isLoading) {
    return (
      <div className="bg-surface border border-border rounded-xl">
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">Chargement des opérations...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-surface border border-border rounded-xl">
        <div className="flex items-center justify-center py-12">
          <p className="text-negative">Erreur lors du chargement des opérations</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="font-display text-lg text-foreground">Opérations</h2>
          {forexCount > 0 && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={showForex}
                onChange={(e) => setShowForex(e.target.checked)}
                className="rounded border-border"
              />
              Afficher change ({forexCount})
            </label>
          )}
        </div>
        <Button
          onPress={handleCreate}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-colors pressed:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          Nouvelle opération
        </Button>
      </div>

      {transactions && transactions.length > 0 ? (
        <DataTable
          data={transactions}
          columns={columns}
          columnFilters={columnFilters}
          density="compact"
        />
      ) : (
        <div className="bg-surface border border-dashed border-border rounded-xl py-12 text-center">
          <Receipt className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground font-medium mb-4">Aucune opération pour le moment</p>
          <Button
            onPress={handleCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajouter ma première opération
          </Button>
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
