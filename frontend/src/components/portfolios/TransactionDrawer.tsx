'use client'

import { useState } from 'react'
import {
  Button,
  Form,
  TextField,
  Label,
  Input,
  Select,
  SelectValue,
  Popover,
  ListBox,
  ListBoxItem,
} from 'react-aria-components'
import { useForm, useStore } from '@tanstack/react-form'
import { ChevronRight } from 'lucide-react'
import { useCreateTransaction, useUpdateTransaction } from '@/hooks/useTransactions'
import { useAssets, useCreateAsset } from '@/hooks/useAssets'
import { TRANSACTION_TYPES, type Transaction, type TransactionType, type AssetType } from '@/types'
import { today, getLocalTimeZone } from '@internationalized/date'
import { Drawer } from '@/components/ui/Drawer'
import { AssetComboBox, DatePickerField } from './transaction-form'

interface TransactionDrawerProps {
  isOpen: boolean
  onClose: () => void
  portfolioId: number
  currency: string
  transaction: Transaction | null
}

const TRANSACTION_TYPES_WITH_ASSET: TransactionType[] = ['BUY', 'SELL', 'DIVIDEND']
const TRANSACTION_TYPES_WITH_QTY_PRICE: TransactionType[] = ['BUY', 'SELL']

interface PendingNewAsset {
  symbol: string
  asset_type: AssetType
}

export function TransactionDrawer({ isOpen, onClose, portfolioId, currency, transaction }: TransactionDrawerProps) {
  const createTransaction = useCreateTransaction()
  const updateTransaction = useUpdateTransaction()
  const createAsset = useCreateAsset()
  const { data: assets } = useAssets()
  const isEditing = !!transaction

  const [assetError, setAssetError] = useState(false)
  const [pendingNewAsset, setPendingNewAsset] = useState<PendingNewAsset | null>(null)

  const form = useForm({
    defaultValues: {
      type: transaction?.type ?? 'DEPOSIT' as string,
      execution_date: transaction?.execution_date ?? today(getLocalTimeZone()).toString(),
      ex_date: transaction?.ex_date ?? null as string | null,
      asset_id: transaction?.asset_id ?? null as number | null,
      quantity: transaction?.quantity ?? null as string | null,
      price: transaction?.price ?? null as string | null,
      amount: transaction?.amount ?? '',
      currency: transaction?.currency ?? currency,
      fees: transaction?.fees ?? '0',
      taxes: transaction?.taxes ?? '0',
      fx_rate: transaction?.fx_rate ?? null as string | null,
      notes: transaction?.notes ?? null as string | null,
    },
    onSubmit: async ({ value }) => {
      const typeRequiresAsset = TRANSACTION_TYPES_WITH_ASSET.includes(value.type as TransactionType)

      if (typeRequiresAsset && !value.asset_id && !pendingNewAsset) {
        setAssetError(true)
        return
      }
      setAssetError(false)

      try {
        let assetId = value.asset_id

        if (typeRequiresAsset && pendingNewAsset && !value.asset_id) {
          const newAsset = await createAsset.mutateAsync({
            symbol: pendingNewAsset.symbol,
            name: pendingNewAsset.symbol,
            asset_type: pendingNewAsset.asset_type,
            currency: value.currency || currency,
          })
          assetId = newAsset.id
        }

        const typeRequiresQtyPrice = TRANSACTION_TYPES_WITH_QTY_PRICE.includes(value.type as TransactionType)

        const payload = {
          ...value,
          portfolio_id: portfolioId,
          type: value.type as TransactionType,
          asset_id: typeRequiresAsset ? assetId : null,
          quantity: typeRequiresQtyPrice ? value.quantity : null,
          price: typeRequiresQtyPrice ? value.price : null,
        }

        if (transaction) {
          await updateTransaction.mutateAsync({ id: transaction.id, ...payload })
        } else {
          await createTransaction.mutateAsync(payload)
        }
        onClose()
      } catch (error) {
        console.error('Failed to save transaction:', error)
      }
    },
  })

  const transactionType = useStore(form.store, (state) => state.values.type) as TransactionType
  const quantity = useStore(form.store, (state) => state.values.quantity)
  const price = useStore(form.store, (state) => state.values.price)
  const requiresAsset = TRANSACTION_TYPES_WITH_ASSET.includes(transactionType)
  const requiresQtyPrice = TRANSACTION_TYPES_WITH_QTY_PRICE.includes(transactionType)

  const handleQuantityOrPriceChange = (field: 'quantity' | 'price', value: string) => {
    form.setFieldValue(field, value)
    const q = field === 'quantity' ? parseFloat(value) : parseFloat(quantity ?? '0')
    const p = field === 'price' ? parseFloat(value) : parseFloat(price ?? '0')
    if (requiresQtyPrice && !isNaN(q) && !isNaN(p) && q > 0 && p > 0) {
      form.setFieldValue('amount', (q * p).toFixed(2))
    }
  }

  const assetItems = assets?.map((a) => ({ id: a.id, symbol: a.symbol, name: a.name })) ?? []

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={isEditing ? "Modifier l'opération" : 'Nouvelle opération'}>
      <Form
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          void form.handleSubmit()
        }}
        className="p-6 space-y-5"
      >
        <div className="grid grid-cols-2 gap-4">
          <form.Field name="type">
            {(field) => (
              <Select selectedKey={field.state.value} onSelectionChange={(key) => field.handleChange(String(key))} className="space-y-1.5">
                <Label className="text-sm font-medium">Type d'opération</Label>
                <Button className="w-full px-3 py-2 border border-border rounded-md bg-background text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/50">
                  <SelectValue />
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </Button>
                <Popover className="w-[var(--trigger-width)] bg-background border border-border rounded-md shadow-lg">
                  <ListBox className="outline-none p-1">
                    {TRANSACTION_TYPES.map((type) => (
                      <ListBoxItem key={type.value} id={type.value} className="px-3 py-2 rounded cursor-pointer hover:bg-secondary focus:bg-secondary outline-none">
                        {type.label}
                      </ListBoxItem>
                    ))}
                  </ListBox>
                </Popover>
              </Select>
            )}
          </form.Field>

          <form.Field name="execution_date">
            {(field) => (
              <DatePickerField label="Date d'exécution" value={field.state.value} onChange={(v) => field.handleChange(v ?? '')} />
            )}
          </form.Field>
        </div>

        {requiresAsset && (
          <>
            <form.Field name="asset_id">
              {(field) => (
                <AssetComboBox
                  assets={assetItems}
                  selectedAssetId={field.state.value}
                  onAssetSelect={(id) => field.handleChange(id)}
                  pendingNewAsset={pendingNewAsset}
                  onPendingNewAssetChange={setPendingNewAsset}
                  hasError={assetError}
                  onErrorClear={() => setAssetError(false)}
                />
              )}
            </form.Field>

            {requiresQtyPrice && (
              <div className="grid grid-cols-2 gap-4">
                <TextField className="space-y-1.5">
                  <Label className="text-sm font-medium">Quantité</Label>
                  <Input
                    value={quantity ?? ''}
                    onChange={(e) => handleQuantityOrPriceChange('quantity', e.target.value)}
                    type="number"
                    step="any"
                    placeholder="0"
                    className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </TextField>

                <TextField className="space-y-1.5">
                  <Label className="text-sm font-medium">Prix unitaire</Label>
                  <Input
                    value={price ?? ''}
                    onChange={(e) => handleQuantityOrPriceChange('price', e.target.value)}
                    type="number"
                    step="any"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </TextField>
              </div>
            )}

            {transactionType === 'DIVIDEND' && (
              <form.Field name="ex_date">
                {(field) => (
                  <DatePickerField label="Date ex-dividende" value={field.state.value} onChange={(v) => field.handleChange(v)} />
                )}
              </form.Field>
            )}
          </>
        )}

        <div className="grid grid-cols-2 gap-4">
          <form.Field name="amount" validators={{ onChange: ({ value }) => (!value ? 'Le montant est requis' : undefined) }}>
            {(field) => (
              <TextField isInvalid={field.state.meta.errors.length > 0} className="space-y-1.5">
                <Label className="text-sm font-medium">Montant{requiresQtyPrice && ' (calculé)'}</Label>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  type="number"
                  step="any"
                  placeholder="0.00"
                  readOnly={requiresQtyPrice}
                  className={`w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50 ${requiresQtyPrice ? 'bg-muted text-muted-foreground cursor-not-allowed' : 'bg-background'}`}
                />
                {field.state.meta.errors.length > 0 && <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>}
              </TextField>
            )}
          </form.Field>

          <form.Field name="currency">
            {(field) => (
              <TextField className="space-y-1.5">
                <Label className="text-sm font-medium">Devise</Label>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="EUR"
                  className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </TextField>
            )}
          </form.Field>

          <form.Field name="fx_rate">
            {(field) => (
              <TextField className="space-y-1.5">
                <Label className="text-sm font-medium">Taux de change</Label>
                <Input
                  value={field.state.value ?? ''}
                  onChange={(e) => field.handleChange(e.target.value || null)}
                  type="number"
                  step="any"
                  placeholder="1.0"
                  className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </TextField>
            )}
          </form.Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <form.Field name="fees">
            {(field) => (
              <TextField className="space-y-1.5">
                <Label className="text-sm font-medium">Frais</Label>
                <Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} type="number" step="any" placeholder="0.00" className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </TextField>
            )}
          </form.Field>
          <form.Field name="taxes">
            {(field) => (
              <TextField className="space-y-1.5">
                <Label className="text-sm font-medium">Taxes</Label>
                <Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} type="number" step="any" placeholder="0.00" className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </TextField>
            )}
          </form.Field>
        </div>
        <form.Field name="notes">
          {(field) => (
            <TextField className="space-y-1.5">
              <Label className="text-sm font-medium">Notes</Label>
              <Input value={field.state.value ?? ''} onChange={(e) => field.handleChange(e.target.value || null)} placeholder="Notes optionnelles..." className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
            </TextField>
          )}
        </form.Field>

        <div className="flex gap-3 pt-6 border-t border-border mt-6">
          <Button type="button" onPress={onClose} className="flex-1 px-4 py-2.5 border border-border rounded-md hover:bg-secondary transition-colors">
            Annuler
          </Button>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button type="submit" isDisabled={isSubmitting} className="flex-1 px-4 py-2.5 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50">
                {isSubmitting ? 'Enregistrement...' : isEditing ? 'Modifier' : 'Créer'}
              </Button>
            )}
          </form.Subscribe>
        </div>
      </Form>
    </Drawer>
  )
}
