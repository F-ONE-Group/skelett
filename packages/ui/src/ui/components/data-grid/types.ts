import type { ReactNode } from 'react'

/** One of an enum column's values, with what it shows as. */
export interface DataGridOption {
  value: string
  label: string
}

interface ColumnBase<Row> {
  /** Stable: saved views name the column by it. */
  id: string
  header: string
  /** The cell's content, such as a link to the record. By default, the value formatted. */
  cell?: (row: Row) => ReactNode
  /** Hidden until a view shows it. */
  defaultHidden?: boolean
  /** Always shown, such as the column that links to the record. */
  required?: boolean
  /** @default true */
  sortable?: boolean
  /** @default true */
  filterable?: boolean
}

export interface DataGridTextColumn<Row> extends ColumnBase<Row> {
  kind: 'text'
  value: (row: Row) => string | null | undefined
  /**
   * Long text, such as a message: in the table, the cell breaks onto more lines where the
   * table would otherwise be wider than its place, instead of keeping to one. It keeps a
   * least width: among more columns than fit, the table scrolls sideways. A card shows every
   * text whole either way.
   */
  wrap?: boolean
}

export interface DataGridNumberColumn<Row> extends ColumnBase<Row> {
  kind: 'number'
  value: (row: Row) => number | null | undefined
}

export interface DataGridDateColumn<Row> extends ColumnBase<Row> {
  kind: 'date'
  /** "YYYY-MM-DD". */
  value: (row: Row) => string | null | undefined
}

export interface DataGridDateTimeColumn<Row> extends ColumnBase<Row> {
  kind: 'datetime'
  /** An ISO date-time with its offset. It filters by the user's day. */
  value: (row: Row) => string | null | undefined
}

export interface DataGridBooleanColumn<Row> extends ColumnBase<Row> {
  kind: 'boolean'
  value: (row: Row) => boolean | null | undefined
}

export interface DataGridEnumColumn<Row> extends ColumnBase<Row> {
  kind: 'enum'
  value: (row: Row) => string | null | undefined
  /** Every value the column has, in the order the filter offers them. */
  options: readonly DataGridOption[]
}

/** A column: what it shows of a row, and what kind of value that is, which sets how it sorts, filters and shows. */
export type DataGridColumn<Row> =
  | DataGridTextColumn<Row>
  | DataGridNumberColumn<Row>
  | DataGridDateColumn<Row>
  | DataGridDateTimeColumn<Row>
  | DataGridBooleanColumn<Row>
  | DataGridEnumColumn<Row>

export interface DataGridSort {
  column: string
  descending: boolean
}

export interface DataGridTextFilter {
  kind: 'text'
  column: string
  operator: 'contains' | 'equals'
  value: string
}

/** Values from min to max, both included; an open end is null. */
export interface DataGridNumberFilter {
  kind: 'number'
  column: string
  min: number | null
  max: number | null
}

/** Days from start to end, "YYYY-MM-DD", both included; an open end is null. */
export interface DataGridDateFilter {
  kind: 'date'
  column: string
  start: string | null
  end: string | null
}

/** Any of the values. */
export interface DataGridEnumFilter {
  kind: 'enum'
  column: string
  values: string[]
}

export interface DataGridBooleanFilter {
  kind: 'boolean'
  column: string
  value: boolean
}

export type DataGridFilter =
  | DataGridTextFilter
  | DataGridNumberFilter
  | DataGridDateFilter
  | DataGridEnumFilter
  | DataGridBooleanFilter

/** What the grid shows of its rows. Columns are by id; the grid drops those it no longer has. */
export interface DataGridConfig {
  /** The visible columns, in their order. */
  columns: string[]
  sort: DataGridSort | null
  search: string
  /** At most one per column. */
  filters: DataGridFilter[]
}

/** A named config to come back to, such as "Open orders". */
export interface DataGridView {
  id: string
  name: string
  /** The view the grid opens with; at most one. */
  isDefault: boolean
  config: DataGridConfig
}

/** Where a grid's views are kept, such as the backend. The grid shows the views as they change. */
export interface DataGridViewStore {
  views: readonly DataGridView[]
  /** Keeps a new view and returns its id. */
  create: (view: Omit<DataGridView, 'id'>) => string
  update: (view: DataGridView) => void
  remove: (id: string) => void
}
