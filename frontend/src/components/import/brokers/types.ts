import type { PreviewResult, ImportResult } from '@/types'

export interface BrokerConfig {
  id: string
  name: string
  description: string
  fileTypes: string[]
  fileExtensions: string[]
  icon: React.ComponentType<{ className?: string }>
}

export interface BrokerImportProps {
  portfolioId: number
  file: File
  onPreviewComplete: (result: PreviewResult) => void
  onImportComplete: (result: ImportResult) => void
  onError: (error: string) => void
  onReset: () => void
}

export interface BrokerPreviewProps {
  portfolioId: number
  portfolioName: string
  file: File
  previewData: PreviewResult
  onImport: () => void
  onReset: () => void
  isImporting: boolean
}
