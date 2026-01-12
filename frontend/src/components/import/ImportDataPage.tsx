import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ChevronLeft,
} from 'lucide-react'
import { Link } from '@tanstack/react-router'
import api from '@/lib/api'
import { usePortfolios } from '@/hooks/usePortfolios'
import type { PreviewResult, ImportResult } from '@/types'
import { BROKERS, getBrokerById } from './brokers/registry'
import { IBKRPreview } from './brokers/IBKRPreview'
import { SaxoPreview } from './brokers/SaxoPreview'

type PageState = 'select-broker' | 'upload' | 'preview' | 'importing' | 'complete'

export function ImportDataPage() {
  const search = useSearch({ from: '/_authenticated/import' })
  const initialPortfolioId = search.portfolioId ? Number(search.portfolioId) : null

  const [selectedBrokerId, setSelectedBrokerId] = useState<string | null>(null)
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<number | null>(initialPortfolioId)
  const [file, setFile] = useState<File | null>(null)
  const [pageState, setPageState] = useState<PageState>('select-broker')
  const [previewData, setPreviewData] = useState<PreviewResult | null>(null)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { data: portfolios, isLoading: portfoliosLoading } = usePortfolios()

  const selectedBroker = selectedBrokerId ? getBrokerById(selectedBrokerId) : null
  const selectedPortfolio = portfolios?.find((p) => p.id === selectedPortfolioId)

  // IBKR mutations (can be extended for other brokers)
  const previewMutation = useMutation({
    mutationFn: async ({ portfolioId, file, brokerId }: { portfolioId: number; file: File; brokerId: string }) => {
      const formData = new FormData()
      formData.append('file', file)
      // Currently only IBKR is supported
      const endpoint = brokerId === 'ibkr'
        ? `/portfolios/${portfolioId}/import/ibkr/preview`
        : `/portfolios/${portfolioId}/import/${brokerId}/preview`
      const { data } = await api.post<PreviewResult>(
        endpoint,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      return data
    },
  })

  const importMutation = useMutation({
    mutationFn: async ({ portfolioId, file, brokerId }: { portfolioId: number; file: File; brokerId: string }) => {
      const formData = new FormData()
      formData.append('file', file)
      const endpoint = brokerId === 'ibkr'
        ? `/portfolios/${portfolioId}/import/ibkr`
        : `/portfolios/${portfolioId}/import/${brokerId}`
      const { data } = await api.post<ImportResult>(
        endpoint,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      return data
    },
  })

  const handleBrokerSelect = (brokerId: string) => {
    setSelectedBrokerId(brokerId)
    setPageState('upload')
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setPreviewData(null)
      setImportResult(null)
    }
  }

  const handlePreview = async () => {
    if (!selectedPortfolioId || !file || !selectedBrokerId) return

    setError(null)
    try {
      const data = await previewMutation.mutateAsync({
        portfolioId: selectedPortfolioId,
        file,
        brokerId: selectedBrokerId,
      })
      setPreviewData(data)
      setPageState('preview')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de la prévisualisation')
    }
  }

  const handleImport = async () => {
    if (!selectedPortfolioId || !file || !selectedBrokerId) return

    setError(null)
    setPageState('importing')
    try {
      const data = await importMutation.mutateAsync({
        portfolioId: selectedPortfolioId,
        file,
        brokerId: selectedBrokerId,
      })
      setImportResult(data)
      setPageState('complete')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec de l\'import')
      setPageState('preview')
    }
  }

  const handleReset = () => {
    setFile(null)
    setPreviewData(null)
    setImportResult(null)
    setError(null)
    setPageState('select-broker')
    setSelectedBrokerId(null)
  }

  const handleBackToUpload = () => {
    setPreviewData(null)
    setError(null)
    setPageState('upload')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-foreground">Import de données</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Importez vos transactions depuis votre courtier
          </p>
        </div>
        {pageState !== 'select-broker' && (
          <button
            onClick={handleReset}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Changer de courtier
          </button>
        )}
      </div>

      {/* Broker Selection */}
      {pageState === 'select-broker' && (
        <div className="space-y-4">
          <h2 className="font-medium text-foreground">Sélectionnez votre courtier</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {BROKERS.map((broker) => {
              const Icon = broker.icon
              return (
                <button
                  key={broker.id}
                  onClick={() => handleBrokerSelect(broker.id)}
                  className="flex items-start gap-4 p-5 bg-surface border border-border rounded-xl hover:border-primary/50 hover:bg-surface-elevated transition-all text-left group"
                >
                  <div className="p-3 bg-primary-muted rounded-lg group-hover:bg-primary/20 transition-colors">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground">{broker.name}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{broker.description}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Formats : {broker.fileExtensions.join(', ')}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Placeholder for future brokers */}
          <div className="flex items-center gap-4 p-5 bg-muted/30 border border-dashed border-border rounded-xl">
            <div className="p-3 bg-muted rounded-lg">
              <Upload className="w-6 h-6 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-medium text-muted-foreground">Autres courtiers</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Support pour Degiro, Trade Republic, Boursorama... bientôt disponible
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Upload Step */}
      {pageState === 'upload' && selectedBroker && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary-muted rounded-lg">
              <selectedBroker.icon className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h2 className="font-display text-lg text-foreground">{selectedBroker.name}</h2>
              <p className="text-sm text-muted-foreground">{selectedBroker.description}</p>
            </div>
          </div>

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
                <option value="">Sélectionnez un portfolio</option>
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
                Fichier {selectedBroker.fileExtensions.join(' / ')}
              </label>
              <label className="flex items-center gap-3 px-4 py-2 bg-background border border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                {file ? (
                  <>
                    <FileText className="w-5 h-5 text-primary" />
                    <span className="text-sm text-foreground truncate flex-1">{file.name}</span>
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
                  accept={selectedBroker.fileExtensions.join(',')}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Preview Button */}
          <div className="flex items-center gap-4 pt-2">
            <button
              onClick={handlePreview}
              disabled={!selectedPortfolioId || !file || previewMutation.isPending}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {previewMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              Prévisualiser
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-negative-muted text-negative rounded-lg">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Preview Results - render broker-specific preview */}
      {pageState === 'preview' && previewData && selectedBrokerId === 'ibkr' && (
        <IBKRPreview
          portfolioName={selectedPortfolio?.name ?? ''}
          previewData={previewData}
          onImport={handleImport}
          onReset={handleBackToUpload}
          isImporting={importMutation.isPending}
        />
      )}

      {pageState === 'preview' && previewData && selectedBrokerId === 'saxo' && (
        <SaxoPreview
          portfolioName={selectedPortfolio?.name ?? ''}
          previewData={previewData}
          onImport={handleImport}
          onReset={handleBackToUpload}
          isImporting={importMutation.isPending}
        />
      )}

      {/* Importing State */}
      {pageState === 'importing' && (
        <div className="bg-surface border border-border rounded-xl p-12 text-center">
          <Loader2 className="w-10 h-10 text-primary mx-auto mb-4 animate-spin" />
          <p className="text-foreground font-medium">Import en cours...</p>
          <p className="text-sm text-muted-foreground mt-1">Cela peut prendre un moment</p>
        </div>
      )}

      {/* Complete State */}
      {pageState === 'complete' && importResult && (
        <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-positive" />
            <div>
              <h2 className="font-display text-lg text-foreground">Import terminé</h2>
              <p className="text-sm text-muted-foreground">
                {importResult.success_count} opérations importées avec succès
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
              <p className="text-xs text-positive/80">Succès</p>
            </div>
            <div className="text-center p-3 bg-negative-muted rounded-lg">
              <p className="text-2xl font-display text-negative">{importResult.error_count}</p>
              <p className="text-xs text-negative/80">Erreurs</p>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <p className="text-2xl font-display text-muted-foreground">
                {importResult.skipped_count}
              </p>
              <p className="text-xs text-muted-foreground">Ignorés</p>
            </div>
          </div>

          {importResult.created_assets.length > 0 && (
            <div className="p-3 bg-accent-muted/50 rounded-lg">
              <p className="text-sm font-medium text-accent mb-1">
                Nouveaux actifs créés ({importResult.created_assets.length}) :
              </p>
              <p className="text-sm text-accent/80">{importResult.created_assets.join(', ')}</p>
            </div>
          )}

          {importResult.error_count > 0 && (
            <div className="p-3 bg-negative-muted/50 rounded-lg max-h-40 overflow-y-auto">
              <p className="text-sm font-medium text-negative mb-1">Erreurs :</p>
              {importResult.items
                .filter((i) => i.status === 'error')
                .map((item, idx) => (
                  <p key={idx} className="text-xs text-negative/80">
                    Ligne {item.row_number}: {item.error_message}
                  </p>
                ))}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover transition-colors"
            >
              Nouvel import
            </button>
            {selectedPortfolioId && (
              <Link
                to="/portfolios/$portfolioId"
                params={{ portfolioId: String(selectedPortfolioId) }}
                className="px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-colors"
              >
                Voir le portfolio
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
