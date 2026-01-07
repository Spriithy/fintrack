import { useState, useCallback } from 'react'
import { useMutation } from '@tanstack/react-query'
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Plus,
} from 'lucide-react'
import api from '@/lib/api'
import { usePortfolios } from '@/hooks/usePortfolios'
import type { PreviewResult, ImportResult } from '@/types'
import { formatDate } from '@/lib/utils'

type PageState = 'upload' | 'preview' | 'importing' | 'complete'

export function ImportTestPage() {
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [pageState, setPageState] = useState<PageState>('upload')
  const [previewData, setPreviewData] = useState<PreviewResult | null>(null)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { data: portfolios, isLoading: portfoliosLoading } = usePortfolios()

  const previewMutation = useMutation({
    mutationFn: async ({ portfolioId, file }: { portfolioId: number; file: File }) => {
      const formData = new FormData()
      formData.append('file', file)
      const { data } = await api.post<PreviewResult>(
        `/portfolios/${portfolioId}/import/ibkr/preview`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      return data
    },
  })

  const importMutation = useMutation({
    mutationFn: async ({ portfolioId, file }: { portfolioId: number; file: File }) => {
      const formData = new FormData()
      formData.append('file', file)
      const { data } = await api.post<ImportResult>(
        `/portfolios/${portfolioId}/import/ibkr`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      return data
    },
  })

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setPreviewData(null)
      setImportResult(null)
      setPageState('upload')
    }
  }, [])

  const handlePreview = async () => {
    if (!selectedPortfolioId || !file) return

    setError(null)
    try {
      const data = await previewMutation.mutateAsync({
        portfolioId: selectedPortfolioId,
        file,
      })
      setPreviewData(data)
      setPageState('preview')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed')
    }
  }

  const handleImport = async () => {
    if (!selectedPortfolioId || !file) return

    setError(null)
    setPageState('importing')
    try {
      const data = await importMutation.mutateAsync({
        portfolioId: selectedPortfolioId,
        file,
      })
      setImportResult(data)
      setPageState('complete')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
      setPageState('preview')
    }
  }

  const handleReset = () => {
    setFile(null)
    setPreviewData(null)
    setImportResult(null)
    setError(null)
    setPageState('upload')
  }

  const selectedPortfolio = portfolios?.find((p) => p.id === selectedPortfolioId)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl text-foreground">Import IBKR - Test</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload an Interactive Brokers activity CSV to preview operations before importing
        </p>
      </div>

      {/* Portfolio Selection + File Upload */}
      <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-2 gap-6">
          {/* Portfolio Selector */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Portfolio cible
            </label>
            <select
              value={selectedPortfolioId || ''}
              onChange={(e) => setSelectedPortfolioId(Number(e.target.value) || null)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              disabled={portfoliosLoading}
            >
              <option value="">Selectionnez un portfolio</option>
              {portfolios?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.broker})
                </option>
              ))}
            </select>
          </div>

          {/* File Input */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Fichier CSV IBKR
            </label>
            <div className="flex gap-3">
              <label className="flex-1 flex items-center gap-3 px-4 py-2 bg-background border border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                {file ? (
                  <>
                    <FileText className="w-5 h-5 text-primary" />
                    <span className="text-sm text-foreground truncate">{file.name}</span>
                    <span className="text-xs text-muted-foreground">
                      ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Choisir un fichier...</span>
                  </>
                )}
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Preview Button */}
        <div className="flex items-center gap-4 pt-2">
          <button
            onClick={handlePreview}
            disabled={!selectedPortfolioId || !file || previewMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {previewMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            Preview
          </button>

          {pageState !== 'upload' && (
            <button
              onClick={handleReset}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-negative-muted text-negative rounded-lg">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Preview Results */}
      {pageState === 'preview' && previewData && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="font-display text-lg text-foreground mb-4">Preview Summary</h2>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center p-3 bg-muted rounded-lg">
                <p className="text-2xl font-display text-foreground">{previewData.total_rows}</p>
                <p className="text-xs text-muted-foreground">Total Operations</p>
              </div>
              <div className="text-center p-3 bg-positive-muted rounded-lg">
                <p className="text-2xl font-display text-positive">
                  {previewData.items.filter((i) => i.asset_exists).length}
                </p>
                <p className="text-xs text-positive/80">Existing Assets</p>
              </div>
              <div className="text-center p-3 bg-accent-muted rounded-lg">
                <p className="text-2xl font-display text-accent">
                  {previewData.new_assets.length}
                </p>
                <p className="text-xs text-accent/80">New Assets</p>
              </div>
              <div className="text-center p-3 bg-negative-muted rounded-lg">
                <p className="text-2xl font-display text-negative">
                  {previewData.errors.length}
                </p>
                <p className="text-xs text-negative/80">Errors</p>
              </div>
            </div>

            {/* New Assets */}
            {previewData.new_assets.length > 0 && (
              <div className="mt-4 p-3 bg-accent-muted/50 rounded-lg">
                <p className="text-sm font-medium text-accent mb-1 flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  New assets to create:
                </p>
                <p className="text-sm text-accent/80">{previewData.new_assets.join(', ')}</p>
              </div>
            )}

            {/* Errors */}
            {previewData.errors.length > 0 && (
              <div className="mt-4 p-3 bg-negative-muted/50 rounded-lg">
                <p className="text-sm font-medium text-negative mb-1">Parse errors:</p>
                <ul className="text-sm text-negative/80 list-disc list-inside">
                  {previewData.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Import Button */}
            <div className="mt-6 flex items-center gap-4">
              <button
                onClick={handleImport}
                disabled={importMutation.isPending || previewData.total_rows === 0}
                className="flex items-center gap-2 px-6 py-2.5 bg-positive text-white font-medium rounded-lg hover:bg-positive/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {importMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Import {previewData.total_rows} operations
              </button>
              <p className="text-xs text-muted-foreground">
                Into: <span className="text-foreground">{selectedPortfolio?.name}</span>
              </p>
            </div>
          </div>

          {/* Verification Tables */}
          <div className="grid grid-cols-2 gap-4">
            {/* Open Positions */}
            {previewData.open_positions && previewData.open_positions.length > 0 && (
              <div className="bg-surface border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border bg-muted/30">
                  <h3 className="font-display text-sm text-foreground">
                    Ending Positions (from report)
                  </h3>
                </div>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-muted-foreground">Symbol</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Qty</th>
                        <th className="px-3 py-2 text-center font-medium text-muted-foreground">Ccy</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Cost Basis</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Mkt Value</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">P/L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {previewData.open_positions.map((pos, i) => (
                        <tr key={i} className="hover:bg-muted/30">
                          <td className="px-3 py-1.5 font-medium">{pos.symbol}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {parseFloat(pos.quantity).toFixed(4)}
                          </td>
                          <td className="px-3 py-1.5 text-center">{pos.currency}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {parseFloat(pos.cost_basis).toFixed(2)}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {parseFloat(pos.market_value).toFixed(2)}
                          </td>
                          <td className={`px-3 py-1.5 text-right tabular-nums ${
                            parseFloat(pos.unrealized_pnl) >= 0 ? 'text-positive' : 'text-negative'
                          }`}>
                            {parseFloat(pos.unrealized_pnl).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Cash Summary */}
            {previewData.cash_summary && previewData.cash_summary.length > 0 && (
              <div className="bg-surface border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border bg-muted/30">
                  <h3 className="font-display text-sm text-foreground">
                    Cash Summary (from report)
                  </h3>
                </div>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-muted-foreground">Currency</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Ending Cash</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Deposits</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Dividends</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">WH Tax</th>
                        <th className="px-3 py-2 text-right font-medium text-muted-foreground">Comms</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {previewData.cash_summary.map((cash, i) => (
                        <tr key={i} className="hover:bg-muted/30">
                          <td className="px-3 py-1.5 font-medium">{cash.currency}</td>
                          <td className="px-3 py-1.5 text-right tabular-nums font-medium">
                            {parseFloat(cash.ending_cash).toFixed(2)}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums text-positive">
                            {parseFloat(cash.total_deposits) > 0 ? `+${parseFloat(cash.total_deposits).toFixed(2)}` : '-'}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums text-accent">
                            {parseFloat(cash.total_dividends) > 0 ? parseFloat(cash.total_dividends).toFixed(2) : '-'}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums text-negative">
                            {parseFloat(cash.total_withholding_tax) > 0 ? `-${parseFloat(cash.total_withholding_tax).toFixed(2)}` : '-'}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">
                            {parseFloat(cash.total_commissions) > 0 ? `-${parseFloat(cash.total_commissions).toFixed(2)}` : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Operations Table */}
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border">
              <h2 className="font-display text-lg text-foreground">
                Operations to Import ({previewData.items.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Symbol
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Qty
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Ccy
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Fees
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Taxes
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      FX Rate
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Asset
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewData.items.map((item) => (
                    <tr key={item.row_number} className="hover:bg-muted/30">
                      <td className="px-4 py-2 text-muted-foreground tabular-nums">
                        {item.row_number}
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${
                            item.transaction_type === 'BUY'
                              ? 'bg-positive-muted text-positive'
                              : item.transaction_type === 'SELL'
                              ? 'bg-negative-muted text-negative'
                              : item.transaction_type === 'DIVIDEND'
                              ? 'bg-accent-muted text-accent'
                              : item.transaction_type === 'DEPOSIT'
                              ? 'bg-primary-muted text-primary'
                              : item.transaction_type === 'WITHDRAWAL'
                              ? 'bg-negative-muted text-negative'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {item.transaction_type}
                        </span>
                      </td>
                      <td className="px-4 py-2 tabular-nums">{formatDate(item.execution_date)}</td>
                      <td className="px-4 py-2 font-medium">
                        {item.symbol || '-'}
                        {item.isin && (
                          <span className="ml-1 text-xs text-muted-foreground">({item.isin})</span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {item.quantity ? parseFloat(item.quantity).toFixed(4) : '-'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">
                        {item.price ? parseFloat(item.price).toFixed(2) : '-'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums font-medium">
                        {parseFloat(item.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-center text-xs">{item.currency}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {parseFloat(item.fees) > 0 ? parseFloat(item.fees).toFixed(2) : '-'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {parseFloat(item.taxes) > 0 ? parseFloat(item.taxes).toFixed(2) : '-'}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">
                        {item.fx_rate ? parseFloat(item.fx_rate).toFixed(4) : '-'}
                      </td>
                      <td className="px-4 py-2 text-center">
                        {item.asset_exists ? (
                          <CheckCircle2 className="w-4 h-4 text-positive inline" />
                        ) : (
                          <Plus className="w-4 h-4 text-accent inline" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Importing State */}
      {pageState === 'importing' && (
        <div className="bg-surface border border-border rounded-xl p-12 text-center">
          <Loader2 className="w-10 h-10 text-primary mx-auto mb-4 animate-spin" />
          <p className="text-foreground font-medium">Importing operations...</p>
          <p className="text-sm text-muted-foreground mt-1">This may take a moment</p>
        </div>
      )}

      {/* Complete State */}
      {pageState === 'complete' && importResult && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-positive" />
            <div>
              <h2 className="font-display text-lg text-foreground">Import Complete</h2>
              <p className="text-sm text-muted-foreground">
                Successfully imported {importResult.success_count} operations
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 mt-4">
            <div className="text-center p-3 bg-muted rounded-lg">
              <p className="text-2xl font-display text-foreground">{importResult.total_rows}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
            <div className="text-center p-3 bg-positive-muted rounded-lg">
              <p className="text-2xl font-display text-positive">{importResult.success_count}</p>
              <p className="text-xs text-positive/80">Success</p>
            </div>
            <div className="text-center p-3 bg-negative-muted rounded-lg">
              <p className="text-2xl font-display text-negative">{importResult.error_count}</p>
              <p className="text-xs text-negative/80">Errors</p>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <p className="text-2xl font-display text-muted-foreground">
                {importResult.skipped_count}
              </p>
              <p className="text-xs text-muted-foreground">Skipped</p>
            </div>
          </div>

          {importResult.created_assets.length > 0 && (
            <div className="p-3 bg-accent-muted/50 rounded-lg">
              <p className="text-sm font-medium text-accent mb-1">
                New assets created ({importResult.created_assets.length}):
              </p>
              <p className="text-sm text-accent/80">{importResult.created_assets.join(', ')}</p>
            </div>
          )}

          {importResult.error_count > 0 && (
            <div className="p-3 bg-negative-muted/50 rounded-lg max-h-40 overflow-y-auto">
              <p className="text-sm font-medium text-negative mb-1">Errors:</p>
              {importResult.items
                .filter((i) => i.status === 'error')
                .map((item, idx) => (
                  <p key={idx} className="text-xs text-negative/80">
                    Row {item.row_number}: {item.error_message}
                  </p>
                ))}
            </div>
          )}

          <button
            onClick={handleReset}
            className="px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-colors"
          >
            Import Another File
          </button>
        </div>
      )}
    </div>
  )
}
