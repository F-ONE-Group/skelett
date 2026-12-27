import { formatDate, formatDateTime, formatNumber, toDateString } from '../../format'
import type { ComponentMessages } from '../messages'
import type { DataGridColumn, DataGridConfig, DataGridEnumColumn, DataGridFilter } from './types'

/** What the column shows of the row: what its value says, or the row's field of its name. */
function valueOf<Row, Value>(column: { id: string; value?: (row: Row) => Value }, row: Row): Value {
  return column.value ? column.value(row) : (row as Record<string, Value>)[column.id]
}

function optionLabel<Row>(column: DataGridEnumColumn<Row>, value: string): string {
  return column.options.find((option) => option.value === value)?.label ?? value
}

/** The cell's value as it shows by default and as search matches it; null while it has none. */
export function cellText<Row>(
  column: DataGridColumn<Row>,
  row: Row,
  locale: string,
  messages: ComponentMessages['dataGrid'],
): string | null {
  switch (column.kind) {
    case 'text':
      return valueOf(column, row) || null
    case 'number': {
      const value = valueOf(column, row)
      return value == null ? null : formatNumber(value, locale)
    }
    case 'date': {
      const value = valueOf(column, row)
      return value ? formatDate(value, locale) : null
    }
    case 'datetime': {
      const value = valueOf(column, row)
      return value ? formatDateTime(value, locale) : null
    }
    case 'boolean': {
      const value = valueOf(column, row)
      return value == null ? null : value ? messages.yes : messages.no
    }
    case 'enum': {
      const value = valueOf(column, row)
      return value ? optionLabel(column, value) : null
    }
  }
}

/** What the column sorts by: enums by their labels, date-times by their instant. */
function sortKey<Row>(column: DataGridColumn<Row>, row: Row): string | number | null {
  switch (column.kind) {
    case 'enum': {
      const value = valueOf(column, row)
      return value ? optionLabel(column, value) : null
    }
    case 'datetime': {
      const value = valueOf(column, row)
      return value ? Date.parse(value) : null
    }
    case 'boolean': {
      const value = valueOf(column, row)
      return value == null ? null : Number(value)
    }
    default: {
      const value = valueOf<Row, string | number | null | undefined>(column, row)
      return value == null || value === '' ? null : value
    }
  }
}

function matches<Row>(column: DataGridColumn<Row>, filter: DataGridFilter, row: Row): boolean {
  const value = valueOf<Row, string | number | boolean | null | undefined>(column, row)
  switch (filter.kind) {
    case 'text': {
      if (typeof value !== 'string') return false
      const text = value.trim().toLowerCase()
      const query = filter.value.trim().toLowerCase()
      return filter.operator === 'equals' ? text === query : text.includes(query)
    }
    case 'number':
      return (
        typeof value === 'number' &&
        (filter.min === null || value >= filter.min) &&
        (filter.max === null || value <= filter.max)
      )
    case 'date': {
      if (typeof value !== 'string' || !value) return false
      const day = column.kind === 'datetime' ? toDateString(new Date(value)) : value
      return (
        (filter.start === null || day >= filter.start) && (filter.end === null || day <= filter.end)
      )
    }
    case 'enum':
      return typeof value === 'string' && filter.values.includes(value)
    case 'boolean':
      return value === filter.value
  }
}

/**
 * The rows the config shows, in its order: those every filter keeps and the search finds in a
 * visible column. Rows without the sorted value go last either way.
 */
export function gridRows<Row>(
  rows: readonly Row[],
  columns: readonly DataGridColumn<Row>[],
  config: DataGridConfig,
  locale: string,
  messages: ComponentMessages['dataGrid'],
): Row[] {
  const byId = new Map(columns.map((column) => [column.id, column]))
  const visible = config.columns.flatMap((id) => byId.get(id) ?? [])
  const filters = config.filters.flatMap((filter) => {
    const column = byId.get(filter.column)
    return column ? [{ filter, column }] : []
  })
  const query = config.search.trim().toLowerCase()
  const kept = rows.filter(
    (row) =>
      filters.every(({ filter, column }) => matches(column, filter, row)) &&
      (!query ||
        visible.some((column) =>
          cellText(column, row, locale, messages)?.toLowerCase().includes(query),
        )),
  )

  const sort = config.sort
  const sortColumn = sort && byId.get(sort.column)
  if (!sort || !sortColumn) return kept
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
  const keyed = kept.map((row) => ({ row, key: sortKey(sortColumn, row) }))
  keyed.sort((left, right) => {
    if (left.key === null || right.key === null) {
      return left.key === right.key ? 0 : left.key === null ? 1 : -1
    }
    const order =
      typeof left.key === 'number' && typeof right.key === 'number'
        ? left.key - right.key
        : collator.compare(String(left.key), String(right.key))
    return sort.descending ? -order : order
  })
  return keyed.map(({ row }) => row)
}
