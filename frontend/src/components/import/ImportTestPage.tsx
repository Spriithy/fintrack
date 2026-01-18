import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import {
  Button,
  Select,
  SelectValue,
  Label,
  Popover,
  ListBox,
  ListBoxItem,
} from 'react-aria-components'
import { Upload, FileText, AlertCircle, Loader2, ArrowRight, ChevronDown } from 'lucide-react'
import api from '@/lib/api'
import { usePortfolios } from '@/hooks/usePortfolios'
import type { PreviewResult, ImportResult } from '@/types'
import {
  PreviewSummary,
  VerificationTables,
  OperationsTable,
  ImportComplete,
} from './preview'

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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setPreviewData(null)
      setImportResult(null)
      setPageState('upload')
    }
  }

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
      <div>
        <h1 className="font-display text-2xl text-foreground">Import IBKR - Test</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload an Interactive Brokers activity CSV to preview operations before importing
        </p>
      </div>

      <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-2 gap-6">
          <Select
            selectedKey={selectedPortfolioId?.toString() ?? ''}
            onSelectionChange={(key) => setSelectedPortfolioId(key ? Number(key) : null)}
            isDisabled={portfoliosLoading}
            className="space-y-2"
          >
            <Label className="text-sm font-medium text-foreground">
              Portfolio cible
            </Label>
            <Button className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/50 data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed">
              <SelectValue>
                {({ selectedText }) => selectedText || 'Selectionnez un portfolio'}
              </SelectValue>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </Button>
            <Popover className="w-[var(--trigger-width)] bg-background border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
              <ListBox className="outline-none p-1">
                {portfolios?.map((p) => (
                  <ListBoxItem
                    key={p.id}
                    id={p.id.toString()}
                    textValue={`${p.name} (${p.broker})`}
                    className="px-3 py-2 rounded cursor-pointer hover:bg-secondary data-[focused]:bg-secondary data-[selected]:bg-primary/10 data-[selected]:text-primary outline-none"
                  >
                    {p.name} ({p.broker})
                  </ListBoxItem>
                ))}
              </ListBox>
            </Popover>
          </Select>

          <div>
            <Label className="block text-sm font-medium text-foreground mb-2">
              Fichier CSV IBKR
            </Label>
            <label className="flex items-center gap-3 px-4 py-2 bg-background border border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors focus-within:ring-2 focus-within:ring-primary/50">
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
                accept=".csv"
                onChange={handleFileSelect}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <Button
            onPress={handlePreview}
            isDisabled={!selectedPortfolioId || !file || previewMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed transition-colors outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50 data-[focus-visible]:ring-offset-2"
          >
            {previewMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            Preview
          </Button>

          {pageState !== 'upload' && (
            <Button
              onPress={handleReset}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50 rounded"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-negative-muted text-negative rounded-lg">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {pageState === 'preview' && previewData && (
        <div className="space-y-4">
          <PreviewSummary
            previewData={previewData}
            portfolioName={selectedPortfolio?.name ?? ''}
            onImport={handleImport}
            onReset={handleReset}
            isImporting={importMutation.isPending}
          />
          <VerificationTables
            openPositions={previewData.open_positions}
            cashSummary={previewData.cash_summary}
          />
          <OperationsTable items={previewData.items} showFxRate />
        </div>
      )}

      {pageState === 'importing' && (
        <div className="bg-surface border border-border rounded-xl p-12 text-center">
          <Loader2 className="w-10 h-10 text-primary mx-auto mb-4 animate-spin" />
          <p className="text-foreground font-medium">Importing operations...</p>
          <p className="text-sm text-muted-foreground mt-1">This may take a moment</p>
        </div>
      )}

      {pageState === 'complete' && importResult && (
        <ImportComplete importResult={importResult} onReset={handleReset} />
      )}
    </div>
  )
}
