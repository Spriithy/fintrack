import {
  DatePicker,
  Label,
  Group,
  DateInput,
  DateSegment,
  Button,
  Popover,
  Calendar,
  CalendarGrid,
  CalendarCell,
  Heading,
} from 'react-aria-components'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { parseDate } from '@internationalized/date'

interface DatePickerFieldProps {
  label: string
  value: string | null
  onChange: (value: string | null) => void
}

export function DatePickerField({ label, value, onChange }: DatePickerFieldProps) {
  return (
    <DatePicker
      value={value ? parseDate(value) : null}
      onChange={(date) => onChange(date?.toString() ?? null)}
      className="space-y-1.5"
    >
      <Label className="text-sm font-medium">{label}</Label>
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
  )
}
