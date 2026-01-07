import { useEffect, useMemo, useState } from 'react'
import {
  Dialog,
  Modal,
  ModalOverlay,
  Heading,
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
  DatePicker,
  DateInput,
  DateSegment,
  Calendar,
  CalendarGrid,
  CalendarCell,
  Group,
  ComboBox,
  Text,
} from 'react-aria-components'
import { useFilter } from 'react-aria'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, ChevronLeft, ChevronRight, Plus, ChevronDown } from 'lucide-react'
import { useCreateTransaction, useUpdateTransaction } from '@/hooks/useTransactions'
import { useAssets, useCreateAsset } from '@/hooks/useAssets'
import { TRANSACTION_TYPES, ASSET_TYPES as ASSET_TYPE_OPTIONS, type Transaction, type TransactionType, type AssetType } from '@/types'
import { parseDate, today, getLocalTimeZone } from '@internationalized/date'

const transactionSchema = z.object({
  type: z.string().min(1, 'Le type est requis'),
  execution_date: z.string().min(1, 'La date est requise'),
  ex_date: z.string().nullable().optional(),
  asset_id: z.number().nullable().optional(),
  quantity: z.string().nullable().optional(),
  price: z.string().nullable().optional(),
  amount: z.string().min(1, 'Le montant est requis'),
  currency: z.string().min(1, 'La devise est requise'),
  fees: z.string().optional(),
  taxes: z.string().optional(),
  notes: z.string().nullable().optional(),
})

type TransactionFormData = z.infer<typeof transactionSchema>

interface TransactionModalProps {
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

export function TransactionModal({ isOpen, onClose, portfolioId, currency, transaction }: TransactionModalProps) {
  const createTransaction = useCreateTransaction()
  const updateTransaction = useUpdateTransaction()
  const createAsset = useCreateAsset()
  const { data: assets } = useAssets()
  const isEditing = !!transaction

  const [assetInputValue, setAssetInputValue] = useState('')
  const [assetError, setAssetError] = useState(false)
  const [pendingNewAsset, setPendingNewAsset] = useState<PendingNewAsset | null>(null)

  const { contains } = useFilter({ sensitivity: 'base' })

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'DEPOSIT',
      execution_date: today(getLocalTimeZone()).toString(),
      ex_date: null,
      asset_id: null,
      quantity: null,
      price: null,
      amount: '',
      currency: currency,
      fees: '0',
      taxes: '0',
      notes: null,
    },
  })

  const transactionType = watch('type') as TransactionType
  const quantity = watch('quantity')
  const price = watch('price')
  const requiresAsset = TRANSACTION_TYPES_WITH_ASSET.includes(transactionType)
  const requiresQtyPrice = TRANSACTION_TYPES_WITH_QTY_PRICE.includes(transactionType)

  // Auto-calculate amount only for BUY/SELL (not DIVIDEND)
  useEffect(() => {
    if (requiresQtyPrice && quantity && price) {
      const q = parseFloat(quantity)
      const p = parseFloat(price)
      if (!isNaN(q) && !isNaN(p)) {
        setValue('amount', (q * p).toFixed(2))
      }
    }
  }, [quantity, price, requiresQtyPrice, setValue])

  useEffect(() => {
    if (isOpen) {
      if (transaction) {
        reset({
          type: transaction.type,
          execution_date: transaction.execution_date,
          ex_date: transaction.ex_date,
          asset_id: transaction.asset_id,
          quantity: transaction.quantity,
          price: transaction.price,
          amount: transaction.amount,
          currency: transaction.currency,
          fees: transaction.fees,
          taxes: transaction.taxes,
          notes: transaction.notes,
        })
        if (transaction.asset) {
          setAssetInputValue(transaction.asset.symbol)
        } else {
          setAssetInputValue('')
        }
        setPendingNewAsset(null)
      } else {
        reset({
          type: 'DEPOSIT',
          execution_date: today(getLocalTimeZone()).toString(),
          ex_date: null,
          asset_id: null,
          quantity: null,
          price: null,
          amount: '',
          currency: currency,
          fees: '0',
          taxes: '0',
          notes: null,
        })
        setAssetInputValue('')
        setAssetError(false)
        setPendingNewAsset(null)
      }
    }
  }, [isOpen, transaction, currency, reset])

  const onSubmit = async (data: TransactionFormData) => {
    const typeRequiresAsset = TRANSACTION_TYPES_WITH_ASSET.includes(data.type as TransactionType)

    if (typeRequiresAsset && !data.asset_id && !pendingNewAsset) {
      setAssetError(true)
      return
    }
    setAssetError(false)

    try {
      let assetId = data.asset_id

      // Create asset if pending
      if (typeRequiresAsset && pendingNewAsset && !data.asset_id) {
        const newAsset = await createAsset.mutateAsync({
          symbol: pendingNewAsset.symbol,
          name: pendingNewAsset.symbol,
          asset_type: pendingNewAsset.asset_type,
          currency: data.currency || currency,
        })
        assetId = newAsset.id
      }

      const typeRequiresQtyPrice = TRANSACTION_TYPES_WITH_QTY_PRICE.includes(data.type as TransactionType)

      const payload = {
        ...data,
        portfolio_id: portfolioId,
        type: data.type as TransactionType,
        asset_id: typeRequiresAsset ? assetId : null,
        quantity: typeRequiresQtyPrice ? data.quantity : null,
        price: typeRequiresQtyPrice ? data.price : null,
      }

      if (isEditing) {
        await updateTransaction.mutateAsync({ id: transaction.id, ...payload })
      } else {
        await createTransaction.mutateAsync(payload)
      }
      onClose()
    } catch (error) {
      console.error('Failed to save transaction:', error)
    }
  }

  const allAssetItems = useMemo(() => {
    return assets?.map(a => ({ id: a.id, symbol: a.symbol, name: a.name })) ?? []
  }, [assets])

  const filteredAssetItems = useMemo(() => {
    if (!assetInputValue.trim()) {
      return allAssetItems
    }
    return allAssetItems.filter(a =>
      contains(a.symbol, assetInputValue) || contains(a.name, assetInputValue)
    )
  }, [allAssetItems, assetInputValue, contains])

  // Show create options when: input has content AND no exact symbol match exists
  const canCreateNewAsset = useMemo(() => {
    const trimmedInput = assetInputValue.trim()
    if (!trimmedInput) return false

    const hasExactMatch = allAssetItems.some(
      a => a.symbol.toLowerCase() === trimmedInput.toLowerCase()
    )
    return !hasExactMatch
  }, [allAssetItems, assetInputValue])

  const newAssetSymbol = assetInputValue.trim().toUpperCase()

  const getAssetTypeLabel = (type: AssetType): string => {
    return ASSET_TYPE_OPTIONS.find(t => t.value === type)?.label ?? type
  }

  const handleAssetInputChange = (value: string) => {
    setAssetInputValue(value)

    // Clear pending new asset if input changes
    if (pendingNewAsset && value.toUpperCase() !== pendingNewAsset.symbol) {
      setPendingNewAsset(null)
    }

    // Clear existing selection if input no longer matches
    const currentAssetId = watch('asset_id')
    if (currentAssetId) {
      const currentAsset = allAssetItems.find(a => a.id === currentAssetId)
      if (currentAsset && !contains(currentAsset.symbol, value)) {
        setValue('asset_id', null)
      }
    }

    if (assetError) setAssetError(false)
  }

  const handleAssetSelectionChange = (key: React.Key | null) => {
    if (key === null) return

    // Check if it's a "create new" option (format: "new-{assetType}")
    const keyStr = String(key)
    if (keyStr.startsWith('new-')) {
      const assetType = keyStr.replace('new-', '') as AssetType
      const symbol = assetInputValue.trim().toUpperCase()
      if (symbol) {
        setPendingNewAsset({ symbol, asset_type: assetType })
        setValue('asset_id', null)
        setAssetInputValue(symbol)
        setAssetError(false)
      }
    } else {
      // Existing asset selected
      const assetId = Number(key)
      const selectedAsset = allAssetItems.find(a => a.id === assetId)
      if (selectedAsset) {
        setValue('asset_id', assetId)
        setAssetInputValue(selectedAsset.symbol)
        setPendingNewAsset(null)
        setAssetError(false)
      }
    }
  }

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <Modal className="w-full max-w-lg bg-background rounded-lg shadow-lg outline-none max-h-[90vh] overflow-y-auto">
        <Dialog className="outline-none">
          {({ close }) => (
            <>
              <div className="flex items-center justify-between p-4 border-b border-border">
                <Heading slot="title" className="text-lg font-semibold">
                  {isEditing ? 'Modifier l\'opération' : 'Nouvelle opération'}
                </Heading>
                <Button
                  onPress={close}
                  className="p-2 hover:bg-secondary rounded-md transition-colors"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <Form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Controller
                    name="type"
                    control={control}
                    render={({ field }) => (
                      <Select
                        selectedKey={field.value}
                        onSelectionChange={(key) => field.onChange(key)}
                        className="space-y-1"
                      >
                        <Label className="text-sm font-medium">Type d'opération</Label>
                        <Button className="w-full px-3 py-2 border border-border rounded-md bg-background text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/50">
                          <SelectValue />
                          <ChevronRight className="w-4 h-4 rotate-90" />
                        </Button>
                        <Popover className="w-[var(--trigger-width)] bg-background border border-border rounded-md shadow-lg">
                          <ListBox className="outline-none p-1">
                            {TRANSACTION_TYPES.map((type) => (
                              <ListBoxItem
                                key={type.value}
                                id={type.value}
                                className="px-3 py-2 rounded cursor-pointer hover:bg-secondary focus:bg-secondary outline-none"
                              >
                                {type.label}
                              </ListBoxItem>
                            ))}
                          </ListBox>
                        </Popover>
                      </Select>
                    )}
                  />

                  <Controller
                    name="execution_date"
                    control={control}
                    render={({ field }) => (
                      <DatePicker
                        value={field.value ? parseDate(field.value) : null}
                        onChange={(date) => field.onChange(date?.toString() ?? null)}
                        className="space-y-1"
                      >
                        <Label className="text-sm font-medium">Date d'exécution</Label>
                        <Group className="w-full px-3 py-2 border border-border rounded-md bg-background flex items-center gap-2 focus-within:ring-2 focus-within:ring-primary/50">
                          <DateInput className="flex-1 flex gap-1">
                            {(segment) => (
                              <DateSegment
                                segment={segment}
                                className="px-0.5 rounded focus:bg-primary focus:text-primary-foreground outline-none"
                              />
                            )}
                          </DateInput>
                          <Button className="p-1 hover:bg-secondary rounded">
                            <ChevronRight className="w-4 h-4 rotate-90" />
                          </Button>
                        </Group>
                        <Popover className="bg-background border border-border rounded-lg shadow-lg p-3">
                          <Calendar className="w-fit">
                            <header className="flex items-center justify-between mb-2">
                              <Button slot="previous" className="p-1 hover:bg-secondary rounded">
                                <ChevronLeft className="w-4 h-4" />
                              </Button>
                              <Heading className="text-sm font-medium" />
                              <Button slot="next" className="p-1 hover:bg-secondary rounded">
                                <ChevronRight className="w-4 h-4" />
                              </Button>
                            </header>
                            <CalendarGrid className="border-separate border-spacing-1">
                              {(date) => (
                                <CalendarCell
                                  date={date}
                                  className="w-8 h-8 flex items-center justify-center rounded text-sm hover:bg-secondary selected:bg-primary selected:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 outside-month:text-muted-foreground"
                                />
                              )}
                            </CalendarGrid>
                          </Calendar>
                        </Popover>
                      </DatePicker>
                    )}
                  />
                </div>

                {requiresAsset && (
                  <>
                    <ComboBox
                      inputValue={assetInputValue}
                      onInputChange={handleAssetInputChange}
                      onSelectionChange={handleAssetSelectionChange}
                      allowsCustomValue
                      allowsEmptyCollection
                      menuTrigger="input"
                      className="space-y-1"
                    >
                      <Label className="text-sm font-medium">Actif</Label>
                      <Group className={`w-full flex ${assetError ? 'ring-2 ring-destructive rounded-md' : ''}`}>
                        <Input
                          placeholder="Rechercher ou créer un actif..."
                          className={`flex-1 px-3 py-2 border rounded-l-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 ${assetError ? 'border-destructive' : 'border-border'}`}
                        />
                        <Button className={`px-3 py-2 border border-l-0 rounded-r-md bg-background hover:bg-secondary ${assetError ? 'border-destructive' : 'border-border'}`}>
                          <ChevronDown className="w-4 h-4" />
                        </Button>
                      </Group>

                      {pendingNewAsset && (
                        <Text slot="description" className="text-sm text-muted-foreground">
                          Nouvel actif : {pendingNewAsset.symbol} ({getAssetTypeLabel(pendingNewAsset.asset_type)})
                        </Text>
                      )}

                      {assetError && (
                        <Text slot="errorMessage" className="text-sm text-destructive">L'actif est requis</Text>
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
                            ...filteredAssetItems.map(asset => ({
                              id: asset.id,
                              type: 'asset' as const,
                              symbol: asset.symbol,
                              name: asset.name,
                            })),
                            ...(canCreateNewAsset
                              ? ASSET_TYPE_OPTIONS.slice(0, 4).map(type => ({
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
                                  <Text slot="label" className="font-medium">{item.symbol}</Text>
                                  {item.name !== item.symbol && (
                                    <Text slot="description" className="text-muted-foreground ml-2">- {item.name}</Text>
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
                                <Text slot="label">{item.label} "{newAssetSymbol}"</Text>
                              </ListBoxItem>
                            )
                          }}
                        </ListBox>
                      </Popover>
                    </ComboBox>

                    {requiresQtyPrice && (
                      <div className="grid grid-cols-2 gap-4">
                        <TextField className="space-y-1">
                          <Label className="text-sm font-medium">Quantité</Label>
                          <Input
                            {...register('quantity')}
                            type="number"
                            step="any"
                            placeholder="0"
                            className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                        </TextField>

                        <TextField className="space-y-1">
                          <Label className="text-sm font-medium">Prix unitaire</Label>
                          <Input
                            {...register('price')}
                            type="number"
                            step="any"
                            placeholder="0.00"
                            className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                        </TextField>
                      </div>
                    )}

                    {transactionType === 'DIVIDEND' && (
                      <Controller
                        name="ex_date"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parseDate(field.value) : null}
                            onChange={(date) => field.onChange(date?.toString() ?? null)}
                            className="space-y-1"
                          >
                            <Label className="text-sm font-medium">Date ex-dividende</Label>
                            <Group className="w-full px-3 py-2 border border-border rounded-md bg-background flex items-center gap-2 focus-within:ring-2 focus-within:ring-primary/50">
                              <DateInput className="flex-1 flex gap-1">
                                {(segment) => (
                                  <DateSegment
                                    segment={segment}
                                    className="px-0.5 rounded focus:bg-primary focus:text-primary-foreground outline-none"
                                  />
                                )}
                              </DateInput>
                              <Button className="p-1 hover:bg-secondary rounded">
                                <ChevronRight className="w-4 h-4 rotate-90" />
                              </Button>
                            </Group>
                            <Popover className="bg-background border border-border rounded-lg shadow-lg p-3">
                              <Calendar className="w-fit">
                                <header className="flex items-center justify-between mb-2">
                                  <Button slot="previous" className="p-1 hover:bg-secondary rounded">
                                    <ChevronLeft className="w-4 h-4" />
                                  </Button>
                                  <Heading className="text-sm font-medium" />
                                  <Button slot="next" className="p-1 hover:bg-secondary rounded">
                                    <ChevronRight className="w-4 h-4" />
                                  </Button>
                                </header>
                                <CalendarGrid className="border-separate border-spacing-1">
                                  {(date) => (
                                    <CalendarCell
                                      date={date}
                                      className="w-8 h-8 flex items-center justify-center rounded text-sm hover:bg-secondary selected:bg-primary selected:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 outside-month:text-muted-foreground"
                                    />
                                  )}
                                </CalendarGrid>
                              </Calendar>
                            </Popover>
                          </DatePicker>
                        )}
                      />
                    )}
                  </>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    isInvalid={!!errors.amount}
                    className="space-y-1"
                  >
                    <Label className="text-sm font-medium">Montant{requiresQtyPrice && ' (calculé)'}</Label>
                    <Input
                      {...register('amount')}
                      type="number"
                      step="any"
                      placeholder="0.00"
                      readOnly={requiresQtyPrice}
                      className={`w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50 ${requiresQtyPrice ? 'bg-muted text-muted-foreground cursor-not-allowed' : 'bg-background'}`}
                    />
                    {errors.amount && (
                      <p className="text-sm text-destructive">{errors.amount.message}</p>
                    )}
                  </TextField>

                  <TextField className="space-y-1">
                    <Label className="text-sm font-medium">Devise</Label>
                    <Input
                      {...register('currency')}
                      placeholder="EUR"
                      className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </TextField>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <TextField className="space-y-1">
                    <Label className="text-sm font-medium">Frais</Label>
                    <Input
                      {...register('fees')}
                      type="number"
                      step="any"
                      placeholder="0.00"
                      className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </TextField>

                  <TextField className="space-y-1">
                    <Label className="text-sm font-medium">Taxes</Label>
                    <Input
                      {...register('taxes')}
                      type="number"
                      step="any"
                      placeholder="0.00"
                      className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </TextField>
                </div>

                <TextField className="space-y-1">
                  <Label className="text-sm font-medium">Notes</Label>
                  <Input
                    {...register('notes')}
                    placeholder="Notes optionnelles..."
                    className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </TextField>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    onPress={close}
                    className="flex-1 px-4 py-2 border border-border rounded-md hover:bg-secondary transition-colors"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    isDisabled={isSubmitting}
                    className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Enregistrement...' : isEditing ? 'Modifier' : 'Créer'}
                  </Button>
                </div>
              </Form>
            </>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
