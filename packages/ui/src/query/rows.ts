import type { DataGridConfig, DataGridFilter, DataGridSort } from '../ui/components/data-grid'

/**
 * The field compared with the value. ilike is text like a pattern, in any case: % is any text and
 * _ any one character, and \ before either of them, or before itself, is that character as
 * written.
 */
export interface RowComparison {
  kind: 'comparison'
  field: string
  operator: 'eq' | 'in' | 'ilike' | 'gt' | 'gte' | 'lt' | 'lte'
  value: string | number | boolean | string[] | null
}

/** One of the comparisons holds. */
export interface RowAny {
  kind: 'any'
  comparisons: RowComparison[]
}

/** A condition on a list's rows, by the fields of the row. */
export type RowFilter = RowComparison | RowAny

/** What a list is asked for: the rows that pass every filter, in the order, from the cursor on. */
export interface RowPageRequest {
  filters: RowFilter[]
  sort: { field: string; descending: boolean }
  cursor?: string | null
  limit?: number
}

/** What a list answers: the rows, and the cursor of the next ones where there are more. */
export interface RowPage<TRow> {
  rows: TRow[]
  nextCursor?: string | null
}

/** A list too long to hold whole: the backend filters, sorts and pages it. */
export interface RowList<TRow> {
  /** The name of the resource the rows are of, which a change to it is signalled under. */
  resource: string
  /**
   * What the rows are of within the resource, such as an environment. Rows of one scope are
   * kept apart from another's, and never shown in its place.
   */
  scope?: string
  /** Fields the search finds its text in even while no column shows them, such as an id. */
  searched?: readonly string[]
  list: (request: RowPageRequest, options?: RequestInit) => Promise<RowPage<TRow>>
}

/** A grid's column as its list knows it: its id is the field of the row it shows. */
export interface RowField {
  id: string
  kind: 'text' | 'number' | 'date' | 'datetime' | 'boolean' | 'enum'
}

/** The field has the value. */
export function comparison(
  field: string,
  operator: RowComparison['operator'],
  value: RowComparison['value'],
): RowComparison {
  return { kind: 'comparison', field, operator, value }
}

/**
 * The field holds text like the pattern, in any case: % stands for any text and _ for any one
 * character. Text a person typed goes into a pattern as written (see verbatim).
 */
export function like(field: string, pattern: string): RowComparison {
  return comparison(field, 'ilike', pattern)
}

/** The text as the part of a pattern that finds it as written: its %, _ and \ stand for themselves. */
export function verbatim(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&')
}

/**
 * What a grid's config asks of a list, without the cursor: its filters as conditions, its
 * search as text found in one of the visible text columns or of the list's searched fields,
 * and its sort, or the default's while it sorts by no column. among narrows the list whatever
 * the config, as a department picked elsewhere does. A time filters by the user's day.
 */
export function rowRequest(
  columns: readonly RowField[],
  config: DataGridConfig,
  defaultSort: DataGridSort,
  {
    searched: alwaysSearched = [],
    among = [],
  }: { searched?: readonly string[]; among?: RowFilter[] } = {},
): Pick<RowPageRequest, 'filters' | 'sort'> {
  const kinds = new Map(columns.map((column) => [column.id, column.kind]))
  const search = config.search.trim()
  const searched = [
    ...new Set([...config.columns.filter((id) => kinds.get(id) === 'text'), ...alwaysSearched]),
  ]
  const sort = config.sort ?? defaultSort
  return {
    filters: [
      ...among,
      ...config.filters.flatMap((filter) => conditions(filter, kinds.get(filter.column))),
      ...(search && searched.length > 0
        ? [
            {
              kind: 'any' as const,
              comparisons: searched.map((id) => like(id, `%${verbatim(search)}%`)),
            },
          ]
        : []),
    ],
    sort: { field: sort.column, descending: sort.descending },
  }
}

/** The filter as conditions on its column's field, all of which a row passes. */
function conditions(filter: DataGridFilter, kind: RowField['kind'] | undefined): RowFilter[] {
  const field = filter.column
  switch (filter.kind) {
    case 'text': {
      const text = verbatim(filter.value.trim())
      return [like(field, filter.operator === 'equals' ? text : `%${text}%`)]
    }
    case 'number':
      return [
        ...(filter.min === null ? [] : [comparison(field, 'gte', filter.min)]),
        ...(filter.max === null ? [] : [comparison(field, 'lte', filter.max)]),
      ]
    case 'date': {
      const time = kind === 'datetime'
      return [
        ...(filter.start === null
          ? []
          : [comparison(field, 'gte', time ? dayStart(filter.start, 0) : filter.start)]),
        ...(filter.end === null
          ? []
          : [
              time
                ? comparison(field, 'lt', dayStart(filter.end, 1))
                : comparison(field, 'lte', filter.end),
            ]),
      ]
    }
    case 'enum':
      return [comparison(field, 'in', filter.values)]
    case 'boolean':
      return [comparison(field, 'eq', filter.value)]
  }
}

/** The instant the user's day starts, or the day so many days after it. */
function dayStart(day: string, daysLater: number): string {
  const start = new Date(`${day}T00:00:00`)
  start.setDate(start.getDate() + daysLater)
  return start.toISOString()
}
