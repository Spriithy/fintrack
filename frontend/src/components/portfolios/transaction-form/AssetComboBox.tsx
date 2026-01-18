import { useState } from 'react'
import {
  ComboBox,
  Label,
  Input,
  Button,
  Popover,
  ListBox,
  ListBoxItem,
  Group,
  Text,
} from 'react-aria-components'
import { useFilter } from 'react-aria'
import { ChevronDown, Plus } from 'lucide-react'
import { ASSET_TYPES as ASSET_TYPE_OPTIONS, type AssetType } from '@/types'

interface AssetItem {
  id: number
  symbol: string
  name: string
}

interface PendingNewAsset {
  symbol: string
  asset_type: AssetType
}

interface AssetComboBoxProps {
  assets: AssetItem[]
  selectedAssetId: number | null
  onAssetSelect: (assetId: number | null) => void
  pendingNewAsset: PendingNewAsset | null
  onPendingNewAssetChange: (pending: PendingNewAsset | null) => void
  hasError: boolean
  onErrorClear: () => void
}

export function AssetComboBox({
  assets,
  selectedAssetId,
  onAssetSelect,
  pendingNewAsset,
  onPendingNewAssetChange,
  hasError,
  onErrorClear,
}: AssetComboBoxProps) {
  const [inputValue, setInputValue] = useState(() => {
    const selected = assets.find((a) => a.id === selectedAssetId)
    return selected?.symbol ?? ''
  })

  const filter = useFilter({ sensitivity: 'base' })

  const filteredAssets = inputValue.trim()
    ? assets.filter(
        (a) => filter.contains(a.symbol, inputValue) || filter.contains(a.name, inputValue)
      )
    : assets

  const canCreateNewAsset = (() => {
    const trimmedInput = inputValue.trim()
    if (!trimmedInput) return false
    return !assets.some((a) => a.symbol.toLowerCase() === trimmedInput.toLowerCase())
  })()

  const newAssetSymbol = inputValue.trim().toUpperCase()

  const getAssetTypeLabel = (type: AssetType): string => {
    return ASSET_TYPE_OPTIONS.find((t) => t.value === type)?.label ?? type
  }

  const handleInputChange = (value: string) => {
    setInputValue(value)
    if (pendingNewAsset && value.toUpperCase() !== pendingNewAsset.symbol) {
      onPendingNewAssetChange(null)
    }
    if (selectedAssetId) {
      const currentAsset = assets.find((a) => a.id === selectedAssetId)
      if (currentAsset && !filter.contains(currentAsset.symbol, value)) {
        onAssetSelect(null)
      }
    }
    if (hasError) onErrorClear()
  }

  const handleSelectionChange = (key: React.Key | null) => {
    if (key === null) return
    const keyStr = String(key)
    if (keyStr.startsWith('new-')) {
      const assetType = keyStr.replace('new-', '') as AssetType
      const symbol = inputValue.trim().toUpperCase()
      if (symbol) {
        onPendingNewAssetChange({ symbol, asset_type: assetType })
        onAssetSelect(null)
        setInputValue(symbol)
        onErrorClear()
      }
    } else {
      const assetId = Number(keyStr)
      const selectedAsset = assets.find((a) => a.id === assetId)
      if (selectedAsset) {
        onAssetSelect(assetId)
        setInputValue(selectedAsset.symbol)
        onPendingNewAssetChange(null)
        onErrorClear()
      }
    }
  }

  return (
    <ComboBox
      inputValue={inputValue}
      onInputChange={handleInputChange}
      onSelectionChange={handleSelectionChange}
      allowsCustomValue
      allowsEmptyCollection
      menuTrigger="input"
      className="space-y-1.5"
    >
      <Label className="text-sm font-medium">Actif</Label>
      <Group className={`w-full flex ${hasError ? 'ring-2 ring-destructive rounded-md' : ''}`}>
        <Input
          placeholder="Rechercher ou créer un actif..."
          className={`flex-1 px-3 py-2 border rounded-l-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 ${hasError ? 'border-destructive' : 'border-border'}`}
        />
        <Button
          className={`px-3 py-2 border border-l-0 rounded-r-md bg-background hover:bg-secondary ${hasError ? 'border-destructive' : 'border-border'}`}
        >
          <ChevronDown className="w-4 h-4" />
        </Button>
      </Group>

      {pendingNewAsset && (
        <Text slot="description" className="text-sm text-muted-foreground">
          Nouvel actif : {pendingNewAsset.symbol} ({getAssetTypeLabel(pendingNewAsset.asset_type)})
        </Text>
      )}

      {hasError && (
        <Text slot="errorMessage" className="text-sm text-destructive">
          L'actif est requis
        </Text>
      )}

      <Popover className="w-[var(--trigger-width)] bg-background border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
        <ListBox
          className="outline-none p-1"
          renderEmptyState={() => (
            <span className="block px-3 py-3 text-center text-muted-foreground text-sm">
              Tapez pour rechercher ou créer un actif
            </span>
          )}
          items={[
            ...filteredAssets.map((asset) => ({
              id: asset.id,
              type: 'asset' as const,
              symbol: asset.symbol,
              name: asset.name,
            })),
            ...(canCreateNewAsset
              ? ASSET_TYPE_OPTIONS.slice(0, 4).map((type) => ({
                  id: `new-${type.value}`,
                  type: 'create' as const,
                  assetType: type.value,
                  label: type.label,
                }))
              : []),
          ]}
        >
          {(item) => {
            if (item.type === 'asset') {
              return (
                <ListBoxItem
                  id={item.id}
                  textValue={item.symbol}
                  className="px-3 py-2 rounded cursor-pointer hover:bg-secondary focus:bg-secondary outline-none"
                >
                  <Text slot="label" className="font-medium">
                    {item.symbol}
                  </Text>
                  {item.name !== item.symbol && (
                    <Text slot="description" className="text-muted-foreground ml-2">
                      - {item.name}
                    </Text>
                  )}
                </ListBoxItem>
              )
            }
            return (
              <ListBoxItem
                id={item.id}
                textValue={newAssetSymbol}
                className="px-3 py-2 rounded cursor-pointer hover:bg-secondary focus:bg-secondary outline-none flex items-center gap-2"
              >
                <Plus className="w-4 h-4 text-primary" />
                <Text slot="label">
                  {item.label} "{newAssetSymbol}"
                </Text>
              </ListBoxItem>
            )
          }}
        </ListBox>
      </Popover>
    </ComboBox>
  )
}
