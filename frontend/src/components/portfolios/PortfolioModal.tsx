'use client'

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
import { useForm } from '@tanstack/react-form'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCreatePortfolio, useUpdatePortfolio } from '@/hooks/usePortfolios'
import { PORTFOLIO_TYPES, type Portfolio } from '@/types'
import { parseDate } from '@internationalized/date'

interface PortfolioModalProps {
  isOpen: boolean
  onClose: () => void
  portfolio: Portfolio | null
}

export function PortfolioModal({ isOpen, onClose, portfolio }: PortfolioModalProps) {
  const createPortfolio = useCreatePortfolio()
  const updatePortfolio = useUpdatePortfolio()
  const isEditing = !!portfolio

  const form = useForm({
    defaultValues: {
      name: portfolio?.name ?? '',
      broker: portfolio?.broker ?? '',
      account_type: portfolio?.account_type ?? 'CTO',
      currency: portfolio?.currency ?? 'EUR',
      opened_at: portfolio?.opened_at ?? null as string | null,
    },
    onSubmit: async ({ value }) => {
      try {
        if (isEditing && portfolio) {
          await updatePortfolio.mutateAsync({ id: portfolio.id, ...value })
        } else {
          await createPortfolio.mutateAsync(value)
        }
        onClose()
      } catch (error) {
        console.error('Failed to save portfolio:', error)
      }
    },
  })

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

              <Form
                onSubmit={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  form.handleSubmit()
                }}
                className="p-4 space-y-4"
              >
                <form.Field
                  name="name"
                  validators={{
                    onChange: ({ value }) => !value ? 'Le nom est requis' : undefined,
                  }}
                >
                  {(field) => (
                    <TextField
                      isInvalid={field.state.meta.errors.length > 0}
                      className="space-y-1"
                    >
                      <Label className="text-sm font-medium">Nom du portefeuille</Label>
                      <Input
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        placeholder="Mon PEA Boursorama"
                        className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                      {field.state.meta.errors.length > 0 && (
                        <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>
                      )}
                    </TextField>
                  )}
                </form.Field>

                <form.Field
                  name="broker"
                  validators={{
                    onChange: ({ value }) => !value ? 'Le courtier est requis' : undefined,
                  }}
                >
                  {(field) => (
                    <TextField
                      isInvalid={field.state.meta.errors.length > 0}
                      className="space-y-1"
                    >
                      <Label className="text-sm font-medium">Courtier</Label>
                      <Input
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        placeholder="Boursorama, Degiro, Trade Republic..."
                        className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                      {field.state.meta.errors.length > 0 && (
                        <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>
                      )}
                    </TextField>
                  )}
                </form.Field>

                <form.Field name="account_type">
                  {(field) => (
                    <Select
                      selectedKey={field.state.value}
                      onSelectionChange={(key) => field.handleChange(String(key))}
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
                </form.Field>

                <form.Field
                  name="currency"
                  validators={{
                    onChange: ({ value }) => !value ? 'La devise est requise' : undefined,
                  }}
                >
                  {(field) => (
                    <TextField
                      isInvalid={field.state.meta.errors.length > 0}
                      className="space-y-1"
                    >
                      <Label className="text-sm font-medium">Devise</Label>
                      <Input
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        placeholder="EUR"
                        className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                      {field.state.meta.errors.length > 0 && (
                        <p className="text-sm text-destructive">{field.state.meta.errors[0]}</p>
                      )}
                    </TextField>
                  )}
                </form.Field>

                <form.Field name="opened_at">
                  {(field) => (
                    <DatePicker
                      value={field.state.value ? parseDate(field.state.value) : null}
                      onChange={(date) => field.handleChange(date?.toString() ?? null)}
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
                </form.Field>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    onPress={close}
                    className="flex-1 px-4 py-2 border border-border rounded-md hover:bg-secondary transition-colors"
                  >
                    Annuler
                  </Button>
                  <form.Subscribe selector={(state) => state.isSubmitting}>
                    {(isSubmitting) => (
                      <Button
                        type="submit"
                        isDisabled={isSubmitting}
                        className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50"
                      >
                        {isSubmitting ? 'Enregistrement...' : isEditing ? 'Modifier' : 'Créer'}
                      </Button>
                    )}
                  </form.Subscribe>
                </div>
              </Form>
            </>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
