'use client'

import { useState } from 'react'
import { Button } from 'react-aria-components'
import { ArrowLeft, Plus, Save, AlertCircle, CheckCircle2, Table2, Info } from 'lucide-react'
import { useBulkCreateTransactions } from '@/hooks/useTransactions'
import { useAssets, useCreateAsset } from '@/hooks/useAssets'
import type { TransactionCreate, Portfolio, Asset, AssetType } from '@/types'
import { BulkTransactionRow } from './bulk-entry/BulkTransactionRow'
import {
  type RowData,
  createEmptyRow,
  TRANSACTION_TYPES_WITH_ASSET,
  TRANSACTION_TYPES_WITH_QTY_PRICE,
} from './bulk-entry/types'

interface BulkTransactionEntryProps {
  portfolio: Portfolio
  onBack: () => void
  onSuccess: () => void
}

export function BulkTransactionEntry({ portfolio, onBack, onSuccess }: BulkTransactionEntryProps) {
  const [rows, setRows] = useState<RowData[]>(() => [
    createEmptyRow(portfolio.currency),
    createEmptyRow(portfolio.currency),
    createEmptyRow(portfolio.currency),
  ])
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const bulkCreate = useBulkCreateTransactions()
  const createAsset = useCreateAsset()
  const { data: assets } = useAssets()

  const findAssetBySymbol = (symbol: string): Asset | undefined => {
    return assets?.find((a) => a.symbol.toLowerCase() === symbol.toLowerCase())
  }

  const updateRow = (id: string, field: keyof RowData, value: string) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row

        const updated = { ...row, [field]: value }

        if ((field === 'quantity' || field === 'price') && TRANSACTION_TYPES_WITH_QTY_PRICE.includes(updated.type)) {
          const qty = parseFloat(updated.quantity) || 0
          const prc = parseFloat(updated.price) || 0
          if (qty && prc) {
            updated.amount = (qty * prc).toFixed(2)
          }
        }

        updated.errors = []
        if (!updated.execution_date) updated.errors.push('Date requise')
        if (TRANSACTION_TYPES_WITH_ASSET.includes(updated.type)) {
          if (!updated.asset_symbol.trim()) updated.errors.push('Actif requis')
        }
        if (TRANSACTION_TYPES_WITH_QTY_PRICE.includes(updated.type)) {
          if (!updated.quantity || parseFloat(updated.quantity) <= 0) updated.errors.push('Quantité requise')
          if (!updated.price || parseFloat(updated.price) <= 0) updated.errors.push('Prix requis')
        }
        if (!updated.amount || parseFloat(updated.amount) <= 0) updated.errors.push('Montant requis')

        updated.isValid = updated.errors.length === 0
        return updated
      })
    )
  }

  const addRow = () => setRows((prev) => [...prev, createEmptyRow(portfolio.currency)])
  const addMultipleRows = (count: number) => {
    setRows((prev) => [...prev, ...Array(count).fill(null).map(() => createEmptyRow(portfolio.currency))])
  }
  const removeRow = (id: string) => setRows((prev) => prev.filter((row) => row.id !== id))
  const duplicateRow = (id: string) => {
    setRows((prev) => {
      const index = prev.findIndex((row) => row.id === id)
      if (index === -1) return prev
      const newRow = { ...prev[index], id: crypto.randomUUID() }
      const updated = [...prev]
      updated.splice(index + 1, 0, newRow)
      return updated
    })
  }

  const validRows = rows.filter((row) => row.isValid)
  const hasValidRows = validRows.length > 0

  const handleSubmit = async () => {
    setSubmitError(null)
    setSubmitSuccess(false)

    if (!hasValidRows) {
      setSubmitError('Aucune ligne valide à soumettre')
      return
    }

    try {
      const assetsToCreate = new Map<string, { symbol: string; asset_type: AssetType }>()
      for (const row of validRows) {
        if (TRANSACTION_TYPES_WITH_ASSET.includes(row.type) && row.asset_symbol) {
          const existingAsset = findAssetBySymbol(row.asset_symbol)
          if (!existingAsset && !assetsToCreate.has(row.asset_symbol.toUpperCase())) {
            assetsToCreate.set(row.asset_symbol.toUpperCase(), {
              symbol: row.asset_symbol.toUpperCase(),
              asset_type: row.asset_type,
            })
          }
        }
      }

      const createdAssets = new Map<string, Asset>()
      for (const [symbol, assetData] of assetsToCreate) {
        const newAsset = await createAsset.mutateAsync({
          symbol: assetData.symbol,
          name: assetData.symbol,
          asset_type: assetData.asset_type,
          currency: portfolio.currency,
        })
        createdAssets.set(symbol, newAsset)
      }

      const transactions: TransactionCreate[] = validRows.map((row) => {
        let assetId: number | null = null
        if (TRANSACTION_TYPES_WITH_ASSET.includes(row.type) && row.asset_symbol) {
          const existingAsset = findAssetBySymbol(row.asset_symbol)
          if (existingAsset) {
            assetId = existingAsset.id
          } else {
            const createdAsset = createdAssets.get(row.asset_symbol.toUpperCase())
            if (createdAsset) assetId = createdAsset.id
          }
        }

        return {
          portfolio_id: portfolio.id,
          type: row.type,
          execution_date: row.execution_date,
          asset_id: assetId,
          quantity: TRANSACTION_TYPES_WITH_QTY_PRICE.includes(row.type) ? row.quantity : null,
          price: TRANSACTION_TYPES_WITH_QTY_PRICE.includes(row.type) ? row.price : null,
          amount: row.amount,
          currency: row.currency,
          fees: row.fees || '0',
          taxes: row.taxes || '0',
          notes: row.notes || null,
        }
      })

      await bulkCreate.mutateAsync(transactions)
      setSubmitSuccess(true)

      setRows((prev) => {
        const invalidRows = prev.filter((row) => !row.isValid)
        return invalidRows.length > 0 ? invalidRows : [createEmptyRow(portfolio.currency)]
      })

      setTimeout(() => onSuccess(), 1500)
    } catch (error) {
      setSubmitError('Erreur lors de la création des opérations')
      console.error(error)
    }
  }

  const totalAmount = validRows.reduce((sum, row) => sum + (parseFloat(row.amount) || 0), 0)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button onPress={onBack} className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="font-display text-2xl text-foreground">Saisie manuelle</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{portfolio.name} • Ajoutez plusieurs opérations en une fois</p>
        </div>
      </div>

      {submitError && (
        <div className="flex items-center gap-3 p-4 bg-negative-muted text-negative rounded-xl animate-scale-in">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{submitError}</p>
        </div>
      )}

      {submitSuccess && (
        <div className="flex items-center gap-3 p-4 bg-positive-muted text-positive rounded-xl animate-scale-in">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{validRows.length} opération{validRows.length > 1 ? 's' : ''} créée{validRows.length > 1 ? 's' : ''} avec succès</p>
        </div>
      )}

      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Table2 className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">{rows.length} ligne{rows.length > 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-positive" />
              <span className="text-sm text-positive">{validRows.length} valide{validRows.length > 1 ? 's' : ''}</span>
            </div>
            {totalAmount > 0 && (
              <div className="text-sm">
                <span className="text-muted-foreground">Total : </span>
                <span className="font-semibold text-primary tabular-nums">
                  {totalAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {portfolio.currency}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button onPress={() => addMultipleRows(5)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors">
              <Plus className="w-3.5 h-3.5" />5 lignes
            </Button>
            <Button onPress={addRow} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors">
              <Plus className="w-3.5 h-3.5" />Ligne
            </Button>
            <Button onPress={handleSubmit} isDisabled={!hasValidRows || bulkCreate.isPending}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              <Save className="w-3.5 h-3.5" />
              {bulkCreate.isPending ? 'Enregistrement...' : `Enregistrer (${validRows.length})`}
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px]">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-10">#</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-28">Type</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-32">Date</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-24">Actif</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-24">Type actif</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-20">Qté</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-20">Prix</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-24">Montant</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-16">Dev.</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-16">Frais</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-16">Taxes</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Notes</th>
                <th className="px-2 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground w-24"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row, index) => (
                <BulkTransactionRow
                  key={row.id}
                  row={row}
                  index={index}
                  canDelete={rows.length > 1}
                  onUpdate={updateRow}
                  onDuplicate={duplicateRow}
                  onRemove={removeRow}
                />
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-border bg-muted/20">
          <Button onPress={addRow} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
            <Plus className="w-4 h-4" />Ajouter une ligne
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-3 p-4 bg-muted/30 rounded-xl">
        <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
        <div className="text-xs text-muted-foreground space-y-1">
          <p>Les actifs non existants seront créés automatiquement lors de l'enregistrement.</p>
          <p>Le montant est calculé automatiquement (Qté × Prix) pour les achats et ventes.</p>
        </div>
      </div>
    </div>
  )
}
