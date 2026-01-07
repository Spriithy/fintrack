import { useState, useCallback, useMemo } from 'react'
import { Button, TooltipTrigger, Tooltip, OverlayArrow } from 'react-aria-components'
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Copy,
  AlertCircle,
  CheckCircle2,
  Table2,
  FileSpreadsheet,
} from 'lucide-react'
import { useBulkCreateTransactions } from '@/hooks/useTransactions'
import { useAssets, useCreateAsset } from '@/hooks/useAssets'
import {
  TRANSACTION_TYPES,
  ASSET_TYPES,
  type TransactionType,
  type TransactionCreate,
  type Portfolio,
  type Asset,
  type AssetType,
} from '@/types'

interface BulkTransactionEntryProps {
  portfolio: Portfolio
  onBack: () => void
  onSuccess: () => void
}

interface RowData {
  id: string
  type: TransactionType
  execution_date: string
  asset_symbol: string
  asset_type: AssetType
  quantity: string
  price: string
  amount: string
  currency: string
  fees: string
  taxes: string
  notes: string
  errors: string[]
  isValid: boolean
}

const createEmptyRow = (currency: string): RowData => ({
  id: crypto.randomUUID(),
  type: 'BUY',
  execution_date: new Date().toISOString().split('T')[0],
  asset_symbol: '',
  asset_type: 'STOCK',
  quantity: '',
  price: '',
  amount: '',
  currency,
  fees: '0',
  taxes: '0',
  notes: '',
  errors: [],
  isValid: false,
})

const TRANSACTION_TYPES_WITH_ASSET: TransactionType[] = ['BUY', 'SELL', 'DIVIDEND']
const TRANSACTION_TYPES_WITH_QTY_PRICE: TransactionType[] = ['BUY', 'SELL']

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

  const findAssetBySymbol = useCallback(
    (symbol: string): Asset | undefined => {
      return assets?.find((a) => a.symbol.toLowerCase() === symbol.toLowerCase())
    },
    [assets]
  )

  const updateRow = useCallback((id: string, field: keyof RowData, value: string) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row

        const updated = { ...row, [field]: value }

        // Auto-calculate amount when quantity and price change (only for BUY/SELL)
        if ((field === 'quantity' || field === 'price') && TRANSACTION_TYPES_WITH_QTY_PRICE.includes(updated.type)) {
          const qty = parseFloat(updated.quantity) || 0
          const prc = parseFloat(updated.price) || 0
          if (qty && prc) {
            updated.amount = (qty * prc).toFixed(2)
          }
        }

        // Validate row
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
  }, [])

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, createEmptyRow(portfolio.currency)])
  }, [portfolio.currency])

  const addMultipleRows = useCallback((count: number) => {
    setRows((prev) => [...prev, ...Array(count).fill(null).map(() => createEmptyRow(portfolio.currency))])
  }, [portfolio.currency])

  const removeRow = useCallback((id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id))
  }, [])

  const duplicateRow = useCallback((id: string) => {
    setRows((prev) => {
      const index = prev.findIndex((row) => row.id === id)
      if (index === -1) return prev
      const newRow = { ...prev[index], id: crypto.randomUUID() }
      const updated = [...prev]
      updated.splice(index + 1, 0, newRow)
      return updated
    })
  }, [])

  const validRows = useMemo(() => rows.filter((row) => row.isValid), [rows])
  const hasValidRows = validRows.length > 0

  const handleSubmit = async () => {
    setSubmitError(null)
    setSubmitSuccess(false)

    if (!hasValidRows) {
      setSubmitError('Aucune ligne valide à soumettre')
      return
    }

    try {
      // First, create any missing assets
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

      // Create missing assets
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

      // Build transactions
      const transactions: TransactionCreate[] = validRows.map((row) => {
        let assetId: number | null = null

        if (TRANSACTION_TYPES_WITH_ASSET.includes(row.type) && row.asset_symbol) {
          const existingAsset = findAssetBySymbol(row.asset_symbol)
          if (existingAsset) {
            assetId = existingAsset.id
          } else {
            const createdAsset = createdAssets.get(row.asset_symbol.toUpperCase())
            if (createdAsset) {
              assetId = createdAsset.id
            }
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

      // Clear valid rows, keep invalid ones
      setRows((prev) => {
        const invalidRows = prev.filter((row) => !row.isValid)
        return invalidRows.length > 0 ? invalidRows : [createEmptyRow(portfolio.currency)]
      })

      setTimeout(() => {
        onSuccess()
      }, 1500)
    } catch (error) {
      setSubmitError('Erreur lors de la création des opérations')
      console.error(error)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            onPress={onBack}
            className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted rounded-lg transition-all group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Retour</span>
          </Button>
          <div>
            <h1 className="font-display text-2xl lg:text-3xl text-foreground flex items-center gap-3">
              <FileSpreadsheet className="w-7 h-7 text-primary" />
              Saisie en lot
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {portfolio.name} • {rows.length} ligne{rows.length > 1 ? 's' : ''} • {validRows.length} valide{validRows.length > 1 ? 's' : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onPress={() => addMultipleRows(5)}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors"
          >
            <Table2 className="w-4 h-4" />
            +5 lignes
          </Button>
          <Button
            onPress={addRow}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-muted text-foreground rounded-lg hover:bg-secondary transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ligne
          </Button>
          <Button
            onPress={handleSubmit}
            isDisabled={!hasValidRows || bulkCreate.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Save className="w-4 h-4" />
            {bulkCreate.isPending ? 'Enregistrement...' : `Enregistrer (${validRows.length})`}
          </Button>
        </div>
      </div>

      {/* Status Messages */}
      {submitError && (
        <div className="flex items-center gap-3 p-4 bg-negative-muted text-negative rounded-lg animate-scale-in">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p>{submitError}</p>
        </div>
      )}

      {submitSuccess && (
        <div className="flex items-center gap-3 p-4 bg-positive-muted text-positive rounded-lg animate-scale-in">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p>{validRows.length} opération{validRows.length > 1 ? 's' : ''} créée{validRows.length > 1 ? 's' : ''} avec succès</p>
        </div>
      )}

      {/* Grid Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1400px]">
          <thead>
            <tr className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <th className="px-2 py-3 text-left w-10">#</th>
              <th className="px-2 py-3 text-left w-28">Type</th>
              <th className="px-2 py-3 text-left w-32">Date</th>
              <th className="px-2 py-3 text-left w-28">Actif</th>
              <th className="px-2 py-3 text-left w-24">Type actif</th>
              <th className="px-2 py-3 text-left w-24">Quantité</th>
              <th className="px-2 py-3 text-left w-24">Prix</th>
              <th className="px-2 py-3 text-left w-28">Montant</th>
              <th className="px-2 py-3 text-left w-20">Devise</th>
              <th className="px-2 py-3 text-left w-20">Frais</th>
              <th className="px-2 py-3 text-left w-20">Taxes</th>
              <th className="px-2 py-3 text-left w-40">Notes</th>
              <th className="px-2 py-3 text-left w-20"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const isAssetRow = TRANSACTION_TYPES_WITH_ASSET.includes(row.type)
              const isQtyPriceRow = TRANSACTION_TYPES_WITH_QTY_PRICE.includes(row.type)
              return (
                <tr
                  key={row.id}
                  className={`group transition-colors ${row.isValid ? 'bg-positive-muted/20' : ''} ${row.errors.length > 0 && row.asset_symbol ? 'bg-negative-muted/10' : ''} hover:bg-muted/30`}
                >
                  <td className="px-2 py-1.5">
                    <span className="text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                  </td>
                  <td className="px-1 py-1">
                    <select
                      value={row.type}
                      onChange={(e) => updateRow(row.id, 'type', e.target.value)}
                      className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors cursor-pointer"
                    >
                      {TRANSACTION_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="date"
                      value={row.execution_date}
                      onChange={(e) => updateRow(row.id, 'execution_date', e.target.value)}
                      className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors"
                    />
                  </td>
                  <td className="px-1 py-1">
                    {isAssetRow ? (
                      <input
                        type="text"
                        value={row.asset_symbol}
                        onChange={(e) => updateRow(row.id, 'asset_symbol', e.target.value.toUpperCase())}
                        placeholder="AAPL"
                        className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 uppercase transition-colors"
                      />
                    ) : (
                      <span className="block px-2 py-2 text-muted-foreground/30">—</span>
                    )}
                  </td>
                  <td className="px-1 py-1">
                    {isAssetRow ? (
                      <select
                        value={row.asset_type}
                        onChange={(e) => updateRow(row.id, 'asset_type', e.target.value)}
                        className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors cursor-pointer"
                      >
                        {ASSET_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="block px-2 py-2 text-muted-foreground/30">—</span>
                    )}
                  </td>
                  <td className="px-1 py-1">
                    {isQtyPriceRow ? (
                      <input
                        type="number"
                        step="any"
                        value={row.quantity}
                        onChange={(e) => updateRow(row.id, 'quantity', e.target.value)}
                        placeholder="0"
                        className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors"
                      />
                    ) : (
                      <span className="block px-2 py-2 text-muted-foreground/30">—</span>
                    )}
                  </td>
                  <td className="px-1 py-1">
                    {isQtyPriceRow ? (
                      <input
                        type="number"
                        step="any"
                        value={row.price}
                        onChange={(e) => updateRow(row.id, 'price', e.target.value)}
                        placeholder="0.00"
                        className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors"
                      />
                    ) : (
                      <span className="block px-2 py-2 text-muted-foreground/30">—</span>
                    )}
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      step="any"
                      value={row.amount}
                      onChange={(e) => updateRow(row.id, 'amount', e.target.value)}
                      placeholder="0.00"
                      readOnly={isQtyPriceRow}
                      className={`w-full px-2 py-2 text-sm rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums font-medium transition-colors ${isQtyPriceRow ? 'bg-primary-muted/30 text-primary cursor-default' : 'bg-transparent hover:bg-muted/50 focus:bg-muted'}`}
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="text"
                      value={row.currency}
                      onChange={(e) => updateRow(row.id, 'currency', e.target.value.toUpperCase())}
                      className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 uppercase transition-colors"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      step="any"
                      value={row.fees}
                      onChange={(e) => updateRow(row.id, 'fees', e.target.value)}
                      placeholder="0"
                      className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      step="any"
                      value={row.taxes}
                      onChange={(e) => updateRow(row.id, 'taxes', e.target.value)}
                      placeholder="0"
                      className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 tabular-nums transition-colors"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="text"
                      value={row.notes}
                      onChange={(e) => updateRow(row.id, 'notes', e.target.value)}
                      placeholder="—"
                      className="w-full px-2 py-2 text-sm bg-transparent hover:bg-muted/50 focus:bg-muted rounded-md focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors placeholder:text-muted-foreground/30"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <div className="flex items-center gap-1">
                      <TooltipTrigger delay={300}>
                        <Button
                          onPress={() => duplicateRow(row.id)}
                          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Tooltip className="bg-surface-elevated text-foreground text-xs px-2.5 py-1.5 rounded-md shadow-lg border border-border">
                          <OverlayArrow>
                            <svg width={8} height={8} viewBox="0 0 8 8" className="fill-surface-elevated stroke-border">
                              <path d="M0 0 L4 4 L8 0" />
                            </svg>
                          </OverlayArrow>
                          Dupliquer la ligne
                        </Tooltip>
                      </TooltipTrigger>
                      <TooltipTrigger delay={300}>
                        <Button
                          onPress={() => removeRow(row.id)}
                          isDisabled={rows.length <= 1}
                          className="p-2 text-muted-foreground hover:text-negative hover:bg-negative-muted rounded-md transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                        <Tooltip className="bg-surface-elevated text-foreground text-xs px-2.5 py-1.5 rounded-md shadow-lg border border-border">
                          <OverlayArrow>
                            <svg width={8} height={8} viewBox="0 0 8 8" className="fill-surface-elevated stroke-border">
                              <path d="M0 0 L4 4 L8 0" />
                            </svg>
                          </OverlayArrow>
                          Supprimer la ligne
                        </Tooltip>
                      </TooltipTrigger>
                      {row.isValid && (
                        <TooltipTrigger delay={300}>
                          <Button className="p-1 cursor-default">
                            <CheckCircle2 className="w-4 h-4 text-positive" />
                          </Button>
                          <Tooltip className="bg-positive-muted text-positive text-xs px-2.5 py-1.5 rounded-md shadow-lg border border-positive/20">
                            <OverlayArrow>
                              <svg width={8} height={8} viewBox="0 0 8 8" className="fill-positive-muted stroke-positive/20">
                                <path d="M0 0 L4 4 L8 0" />
                              </svg>
                            </OverlayArrow>
                            Ligne valide
                          </Tooltip>
                        </TooltipTrigger>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 mt-2">
        <p className="text-sm text-muted-foreground">
          <span className="text-foreground font-medium">{validRows.length}</span> opération{validRows.length > 1 ? 's' : ''} prête{validRows.length > 1 ? 's' : ''} • {' '}
          <span className="text-primary font-semibold tabular-nums">
            {validRows.reduce((sum, row) => sum + (parseFloat(row.amount) || 0), 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {portfolio.currency}
          </span>
          {' '}total
        </p>
        <Button
          onPress={addRow}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajouter une ligne
        </Button>
      </div>

      {/* Help Text */}
      <div className="text-xs text-muted-foreground/70 space-y-0.5 pt-6">
        <p>• Les actifs non existants seront créés automatiquement</p>
        <p>• Le montant est calculé automatiquement pour les achats et ventes</p>
      </div>
    </div>
  )
}
