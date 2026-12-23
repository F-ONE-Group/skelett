import { use, useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { decimalSeparator, parseDecimal, useLocale } from '../../format'
import { Button } from '../button'
import { FilterIcon } from '../Icons'
import { Input } from '../input'
import { Label } from '../label'
import { ComponentMessagesContext } from '../messages'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select'
import { ToggleGroup, ToggleGroupItem } from '../toggle-group'
import type {
  DataGridColumn,
  DataGridDateFilter,
  DataGridEnumFilter,
  DataGridFilter,
  DataGridNumberFilter,
  DataGridOption,
  DataGridTextFilter,
} from './types'
import styles from './DataGrid.module.css'

export interface ColumnFilterProps<Row> {
  column: DataGridColumn<Row>
  /** The column's filter, of its kind, while it has one. */
  filter: DataGridFilter | undefined
  /** null clears the filter. */
  onChange: (filter: DataGridFilter | null) => void
}

/** The header's filter button, highlighted while the column is filtered, and its popover. */
export function ColumnFilter<Row>({ column, filter, onChange }: ColumnFilterProps<Row>) {
  const messages = use(ComponentMessagesContext).dataGrid
  const [open, setOpen] = useState(false)
  const apply = (next: DataGridFilter | null) => {
    onChange(next)
    setOpen(false)
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant={filter ? 'soft' : 'ghost'}
            intent={filter ? 'accent' : 'neutral'}
            size="sm"
            iconOnly
            aria-label={messages.filter(column.header)}
            aria-pressed={Boolean(filter)}
          />
        }
      >
        <FilterIcon data-icon="only" />
      </PopoverTrigger>
      <PopoverContent align="start">
        <PopoverTitle className={styles.filterTitle}>{messages.filter(column.header)}</PopoverTitle>
        <FilterForm column={column} filter={filter} onApply={apply} />
      </PopoverContent>
    </Popover>
  )
}

interface FormProps<Filter> {
  column: string
  filter: Filter | undefined
  onApply: (filter: DataGridFilter | null) => void
}

function FilterForm<Row>({
  column,
  filter,
  onApply,
}: {
  column: DataGridColumn<Row>
  filter: DataGridFilter | undefined
  onApply: (filter: DataGridFilter | null) => void
}) {
  const props = { column: column.id, onApply }
  switch (column.kind) {
    case 'text':
      return <TextFilterForm {...props} filter={filter?.kind === 'text' ? filter : undefined} />
    case 'number':
      return <NumberFilterForm {...props} filter={filter?.kind === 'number' ? filter : undefined} />
    case 'date':
    case 'datetime':
      return <DateFilterForm {...props} filter={filter?.kind === 'date' ? filter : undefined} />
    case 'boolean':
      return (
        <BooleanFilterForm
          {...props}
          value={filter?.kind === 'boolean' ? filter.value : undefined}
        />
      )
    case 'enum':
      return (
        <EnumFilterForm
          {...props}
          options={column.options}
          filter={filter?.kind === 'enum' ? filter : undefined}
        />
      )
  }
}

/** The fields, then Clear and Apply. Apply is also Enter in a field. */
function FilterShell({
  canApply,
  onSubmit,
  onClear,
  children,
}: {
  canApply: boolean
  onSubmit: () => void
  onClear: () => void
  children: ReactNode
}) {
  const messages = use(ComponentMessagesContext).dataGrid
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (canApply) onSubmit()
  }
  return (
    <form className={styles.filterForm} onSubmit={submit}>
      {children}
      <div className={styles.filterActions}>
        <Button type="button" variant="ghost" intent="neutral" onClick={onClear}>
          {messages.clear}
        </Button>
        <Button type="submit" disabled={!canApply}>
          {messages.apply}
        </Button>
      </div>
    </form>
  )
}

function TextFilterForm({ column, filter, onApply }: FormProps<DataGridTextFilter>) {
  const messages = use(ComponentMessagesContext).dataGrid
  const textOperators: { value: DataGridTextFilter['operator']; label: string }[] = [
    { value: 'contains', label: messages.contains },
    { value: 'equals', label: messages.equals },
  ]
  const [operator, setOperator] = useState(filter?.operator ?? 'contains')
  const [value, setValue] = useState(filter?.value ?? '')
  return (
    <FilterShell
      canApply={value.trim() !== ''}
      onSubmit={() => onApply({ kind: 'text', column, operator, value: value.trim() })}
      onClear={() => onApply(null)}
    >
      <Select
        items={textOperators}
        value={operator}
        onValueChange={(next) => {
          if (next) setOperator(next)
        }}
      >
        <SelectTrigger aria-label={messages.match}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {textOperators.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        aria-label={messages.value}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        autoFocus
      />
    </FilterShell>
  )
}

/** From and To side by side, each with its label. */
function RangeFields({ from, to }: { from: ReactNode; to: ReactNode }) {
  return (
    <div className={styles.range}>
      {from}
      {to}
    </div>
  )
}

function RangeField({
  label,
  invalid,
  ...props
}: { label: string; invalid?: boolean } & Parameters<typeof Input>[0]) {
  const id = useId()
  return (
    <div className={styles.rangeField}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={invalid || undefined} {...props} />
    </div>
  )
}

/** The number typed, null for none, undefined for text that is no number. */
function typedNumber(text: string, locale: string): number | null | undefined {
  if (!text.trim()) return null
  const parsed = parseDecimal(text, locale)
  return parsed === undefined ? undefined : Number(parsed)
}

function NumberFilterForm({ column, filter, onApply }: FormProps<DataGridNumberFilter>) {
  const messages = use(ComponentMessagesContext).dataGrid
  const locale = useLocale()
  const shown = (value: number | null | undefined) =>
    value == null ? '' : String(value).replace('.', decimalSeparator(locale))
  const [minText, setMinText] = useState(shown(filter?.min))
  const [maxText, setMaxText] = useState(shown(filter?.max))
  const min = typedNumber(minText, locale)
  const max = typedNumber(maxText, locale)
  const canApply =
    min !== undefined &&
    max !== undefined &&
    (min !== null || max !== null) &&
    (min === null || max === null || min <= max)
  return (
    <FilterShell
      canApply={canApply}
      onSubmit={() => onApply({ kind: 'number', column, min: min ?? null, max: max ?? null })}
      onClear={() => onApply(null)}
    >
      <RangeFields
        from={
          <RangeField
            label={messages.from}
            inputMode="decimal"
            value={minText}
            invalid={min === undefined}
            onChange={(event) => setMinText(event.target.value)}
            autoFocus
          />
        }
        to={
          <RangeField
            label={messages.to}
            inputMode="decimal"
            value={maxText}
            invalid={max === undefined}
            onChange={(event) => setMaxText(event.target.value)}
          />
        }
      />
    </FilterShell>
  )
}

function DateFilterForm({ column, filter, onApply }: FormProps<DataGridDateFilter>) {
  const messages = use(ComponentMessagesContext).dataGrid
  const [start, setStart] = useState(filter?.start ?? '')
  const [end, setEnd] = useState(filter?.end ?? '')
  return (
    <FilterShell
      canApply={Boolean(start || end) && (!start || !end || start <= end)}
      onSubmit={() => onApply({ kind: 'date', column, start: start || null, end: end || null })}
      onClear={() => onApply(null)}
    >
      <RangeFields
        from={
          <RangeField
            label={messages.from}
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            autoFocus
          />
        }
        to={
          <RangeField
            label={messages.to}
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        }
      />
    </FilterShell>
  )
}

function BooleanFilterForm({
  column,
  value,
  onApply,
}: Omit<FormProps<never>, 'filter'> & { value: boolean | undefined }) {
  const messages = use(ComponentMessagesContext).dataGrid
  const [selected, setSelected] = useState(value)
  return (
    <FilterShell
      canApply={selected !== undefined}
      onSubmit={() => onApply({ kind: 'boolean', column, value: selected ?? true })}
      onClear={() => onApply(null)}
    >
      <ToggleGroup
        aria-label={messages.value}
        variant="outline"
        value={selected === undefined ? [] : [String(selected)]}
        onValueChange={(next) => setSelected(next.length ? next[0] === 'true' : undefined)}
      >
        <ToggleGroupItem value="true">{messages.yes}</ToggleGroupItem>
        <ToggleGroupItem value="false">{messages.no}</ToggleGroupItem>
      </ToggleGroup>
    </FilterShell>
  )
}

function EnumFilterForm({
  column,
  filter,
  options,
  onApply,
}: FormProps<DataGridEnumFilter> & { options: readonly DataGridOption[] }) {
  const messages = use(ComponentMessagesContext).dataGrid
  const [values, setValues] = useState(filter?.values ?? [])
  return (
    <FilterShell
      canApply={values.length > 0}
      onSubmit={() => onApply({ kind: 'enum', column, values })}
      onClear={() => onApply(null)}
    >
      <ToggleGroup
        aria-label={messages.values}
        variant="outline"
        spacing="spaced"
        size="sm"
        multiple
        value={values}
        onValueChange={setValues}
        className={styles.options}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </FilterShell>
  )
}
