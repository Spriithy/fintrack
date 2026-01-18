import {
  Button,
  Select,
  SelectValue,
  Label,
  Popover,
  ListBox,
  ListBoxItem,
} from 'react-aria-components'
import { Upload, FileText, Loader2, ArrowRight, ChevronDown } from 'lucide-react'
import type { Portfolio } from '@/types'
import type { BrokerConfig } from './brokers/registry'

interface UploadStepProps {
  broker: BrokerConfig
  portfolios: Portfolio[] | undefined
  portfoliosLoading: boolean
  selectedPortfolioId: number | null
  onPortfolioChange: (id: number | null) => void
  file: File | null
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onPreview: () => void
  isPreviewing: boolean
}

export function UploadStep({
  broker,
  portfolios,
  portfoliosLoading,
  selectedPortfolioId,
  onPortfolioChange,
  file,
  onFileSelect,
  onPreview,
  isPreviewing,
}: UploadStepProps) {
  const Icon = broker.icon

  return (
    <div className="bg-surface border border-border rounded-xl p-6 space-y-6">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-primary-muted rounded-lg">
          <Icon className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="font-display text-lg text-foreground">{broker.name}</h2>
          <p className="text-sm text-muted-foreground">{broker.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Portfolio Selector */}
        <Select
          selectedKey={selectedPortfolioId?.toString() ?? ''}
          onSelectionChange={(key) => onPortfolioChange(key ? Number(key) : null)}
          isDisabled={portfoliosLoading}
          className="space-y-2"
        >
          <Label className="text-sm font-medium text-foreground">
            Portfolio cible
          </Label>
          <Button className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/50 data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed">
            <SelectValue>
              {({ selectedText }) => selectedText || 'Sélectionnez un portfolio'}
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

        {/* File Input */}
        <div>
          <Label className="block text-sm font-medium text-foreground mb-2">
            Fichier {broker.fileExtensions.join(' / ')}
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
              accept={broker.fileExtensions.join(',')}
              onChange={onFileSelect}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Preview Button */}
      <div className="flex items-center gap-4 pt-2">
        <Button
          onPress={onPreview}
          isDisabled={!selectedPortfolioId || !file || isPreviewing}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary-hover data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed transition-colors outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-primary/50 data-[focus-visible]:ring-offset-2"
        >
          {isPreviewing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
          Prévisualiser
        </Button>
      </div>
    </div>
  )
}
