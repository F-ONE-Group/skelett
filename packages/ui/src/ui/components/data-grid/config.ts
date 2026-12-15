import type { DataGridColumn, DataGridConfig, DataGridFilter } from './types'

/** The kind of filter a column takes: a date-time filters by its day. */
export function filterKind<Row>(column: DataGridColumn<Row>): DataGridFilter['kind'] {
  return column.kind === 'datetime' ? 'date' : column.kind
}

/** Every column not hidden by default, in their order, unsorted and unfiltered. */
export function defaultConfig<Row>(columns: readonly DataGridColumn<Row>[]): DataGridConfig {
  return {
    columns: columns
      .filter((column) => column.required || !column.defaultHidden)
      .map(({ id }) => id),
    sort: null,
    search: '',
    filters: [],
  }
}

/**
 * The config as the grid can apply it: columns it no longer has dropped, required columns shown,
 * and sorts and filters a column no longer takes dropped. A saved view stays as saved.
 */
export function normalizeConfig<Row>(
  config: DataGridConfig,
  columns: readonly DataGridColumn<Row>[],
): DataGridConfig {
  const byId = new Map(columns.map((column) => [column.id, column]))
  const shown = [...new Set(config.columns)].filter((id) => byId.has(id))
  const missing = columns.filter((column) => column.required && !shown.includes(column.id))
  const visible = [...missing.map(({ id }) => id), ...shown]
  if (visible.length === 0 && columns.length > 0) visible.push(columns[0].id)

  const sortColumn = config.sort && byId.get(config.sort.column)
  const filtered = new Set<string>()
  const filters = config.filters.filter((filter) => {
    const column = byId.get(filter.column)
    const applies =
      column !== undefined &&
      column.filterable !== false &&
      filterKind(column) === filter.kind &&
      !filtered.has(filter.column)
    filtered.add(filter.column)
    return applies
  })
  return {
    columns: visible,
    sort: sortColumn && sortColumn.sortable !== false ? config.sort : null,
    search: config.search,
    filters,
  }
}
