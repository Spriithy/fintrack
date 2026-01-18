import type { PreviewResult } from '@/types'
import { PreviewSummary, VerificationTables, OperationsTable } from '../preview'

interface SaxoPreviewProps {
  portfolioName: string
  previewData: PreviewResult
  onImport: () => void
  onReset: () => void
  isImporting: boolean
}

export function SaxoPreview({
  portfolioName,
  previewData,
  onImport,
  onReset,
  isImporting,
}: SaxoPreviewProps) {
  return (
    <div className="space-y-4">
      <PreviewSummary
        previewData={previewData}
        portfolioName={portfolioName}
        onImport={onImport}
        onReset={onReset}
        isImporting={isImporting}
      />
      <VerificationTables
        openPositions={previewData.open_positions}
        cashSummary={previewData.cash_summary}
      />
      <OperationsTable items={previewData.items} showFxRate />
    </div>
  )
}
