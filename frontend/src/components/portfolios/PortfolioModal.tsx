import { useEffect } from 'react'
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
} from 'react-aria-components'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCreatePortfolio, useUpdatePortfolio } from '@/hooks/usePortfolios'
import { PORTFOLIO_TYPES, type Portfolio } from '@/types'
import { parseDate } from '@internationalized/date'

const portfolioSchema = z.object({
  name: z.string().min(1, 'Le nom est requis'),
  broker: z.string().min(1, 'Le courtier est requis'),
  account_type: z.string().min(1, 'Le type de compte est requis'),
  currency: z.string().min(1, 'La devise est requise'),
  opened_at: z.string().nullable().optional(),
})

type PortfolioFormData = z.infer<typeof portfolioSchema>

interface PortfolioModalProps {
  isOpen: boolean
  onClose: () => void
  portfolio: Portfolio | null
}

export function PortfolioModal({ isOpen, onClose, portfolio }: PortfolioModalProps) {
  const createPortfolio = useCreatePortfolio()
  const updatePortfolio = useUpdatePortfolio()
  const isEditing = !!portfolio

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PortfolioFormData>({
    resolver: zodResolver(portfolioSchema),
    defaultValues: {
      name: '',
      broker: '',
      account_type: 'CTO',
      currency: 'EUR',
      opened_at: null,
    },
  })

  useEffect(() => {
    if (isOpen) {
      if (portfolio) {
        reset({
          name: portfolio.name,
          broker: portfolio.broker,
          account_type: portfolio.account_type,
          currency: portfolio.currency,
          opened_at: portfolio.opened_at,
        })
      } else {
        reset({
          name: '',
          broker: '',
          account_type: 'CTO',
          currency: 'EUR',
          opened_at: null,
        })
      }
    }
  }, [isOpen, portfolio, reset])

  const onSubmit = async (data: PortfolioFormData) => {
    try {
      if (isEditing) {
        await updatePortfolio.mutateAsync({ id: portfolio.id, ...data })
      } else {
        await createPortfolio.mutateAsync(data)
      }
      onClose()
    } catch (error) {
      console.error('Failed to save portfolio:', error)
    }
  }

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <Modal className="w-full max-w-md bg-background rounded-lg shadow-lg outline-none">
        <Dialog className="outline-none">
          {({ close }) => (
            <>
              <div className="flex items-center justify-between p-4 border-b border-border">
                <Heading slot="title" className="text-lg font-semibold">
                  {isEditing ? 'Modifier le portefeuille' : 'Nouveau portefeuille'}
                </Heading>
                <Button
                  onPress={close}
                  className="p-2 hover:bg-secondary rounded-md transition-colors"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <Form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4">
                <TextField
                  isInvalid={!!errors.name}
                  className="space-y-1"
                >
                  <Label className="text-sm font-medium">Nom du portefeuille</Label>
                  <Input
                    {...register('name')}
                    placeholder="Mon PEA Boursorama"
                    className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive">{errors.name.message}</p>
                  )}
                </TextField>

                <TextField
                  isInvalid={!!errors.broker}
                  className="space-y-1"
                >
                  <Label className="text-sm font-medium">Courtier</Label>
                  <Input
                    {...register('broker')}
                    placeholder="Boursorama, Degiro, Trade Republic..."
                    className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  {errors.broker && (
                    <p className="text-sm text-destructive">{errors.broker.message}</p>
                  )}
                </TextField>

                <Controller
                  name="account_type"
                  control={control}
                  render={({ field }) => (
                    <Select
                      selectedKey={field.value}
                      onSelectionChange={(key) => field.onChange(key)}
                      className="space-y-1"
                    >
                      <Label className="text-sm font-medium">Type de compte</Label>
                      <Button className="w-full px-3 py-2 border border-border rounded-md bg-background text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/50">
                        <SelectValue />
                        <ChevronRight className="w-4 h-4 rotate-90" />
                      </Button>
                      <Popover className="w-[var(--trigger-width)] bg-background border border-border rounded-md shadow-lg">
                        <ListBox className="outline-none p-1">
                          {PORTFOLIO_TYPES.map((type) => (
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

                <TextField
                  isInvalid={!!errors.currency}
                  className="space-y-1"
                >
                  <Label className="text-sm font-medium">Devise</Label>
                  <Input
                    {...register('currency')}
                    placeholder="EUR"
                    className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  {errors.currency && (
                    <p className="text-sm text-destructive">{errors.currency.message}</p>
                  )}
                </TextField>

                <Controller
                  name="opened_at"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      value={field.value ? parseDate(field.value) : null}
                      onChange={(date) => field.onChange(date?.toString() ?? null)}
                      className="space-y-1"
                    >
                      <Label className="text-sm font-medium">Date d'ouverture</Label>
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
