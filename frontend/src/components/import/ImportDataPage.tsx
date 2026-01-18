import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useSearch } from '@tanstack/react-router'
import { AlertCircle, Loader2, ChevronLeft } from 'lucide-react'
import api from '@/lib/api'
import { usePortfolios } from '@/hooks/usePortfolios'
import type { PreviewResult, ImportResult } from '@/types'
import { getBrokerById } from './brokers/registry'
import { IBKRPreview } from './brokers/IBKRPreview'
import { SaxoPreview } from './brokers/SaxoPreview'
import { BrokerSelector } from './BrokerSelector'
import { UploadStep } from './UploadStep'
import { ImportComplete } from './ImportComplete'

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

  const previewMutation = useMutation({
    mutationFn: async ({ portfolioId, file, brokerId }: { portfolioId: number; file: File; brokerId: string }) => {
      const formData = new FormData()
      formData.append('file', file)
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

      {pageState === 'select-broker' && <BrokerSelector onSelect={handleBrokerSelect} />}

      {pageState === 'upload' && selectedBroker && (
        <UploadStep
          broker={selectedBroker}
          portfolios={portfolios}
          portfoliosLoading={portfoliosLoading}
          selectedPortfolioId={selectedPortfolioId}
          onPortfolioChange={setSelectedPortfolioId}
          file={file}
          onFileSelect={handleFileSelect}
          onPreview={handlePreview}
          isPreviewing={previewMutation.isPending}
        />
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-negative-muted text-negative rounded-lg">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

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

      {pageState === 'importing' && (
        <div className="bg-surface border border-border rounded-xl p-12 text-center">
          <Loader2 className="w-10 h-10 text-primary mx-auto mb-4 animate-spin" />
          <p className="text-foreground font-medium">Import en cours...</p>
          <p className="text-sm text-muted-foreground mt-1">Cela peut prendre un moment</p>
        </div>
      )}

      {pageState === 'complete' && importResult && (
        <ImportComplete result={importResult} portfolioId={selectedPortfolioId} onReset={handleReset} />
      )}
    </div>
  )
}
