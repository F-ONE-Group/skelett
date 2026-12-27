import type { ReactNode } from 'react'

/** One of an enum column's values, with what it shows as. */
export interface DataGridOption {
  value: string
  label: string
}

interface ColumnBase {
  header: string
  /** Hidden until a view shows it. */
  defaultHidden?: boolean
  /** Always shown, such as the column that links to the record. */
  required?: boolean
  /** @default true */
  sortable?: boolean
  /** @default true */
  filterable?: boolean
}

/** The fields of a row that hold such a value. */
type FieldOf<Row, Value> = {
  [Field in keyof Row & string]: Row[Field] extends Value | null | undefined ? Field : never
}[keyof Row & string]

/**
 * What a column shows of a row. A column named after a field of the row shows that field, and
 * says no more; any other says what its value is.
 */
type Shows<Row, Value> = {
  /** The cell's content, such as a link to the record. By default, the value formatted. */
  cell?: (row: Row) => ReactNode
} & (
  | {
      /** Stable: saved views name the column by it. The row's field, where the column shows one. */
      id: FieldOf<Row, Value>
      value?: undefined
    }
  | {
      id: string
      /** The row's value in this column, which it sorts, filters and is searched by. */
      value: (row: Row) => Value | null | undefined
    }
)

export type DataGridTextColumn<Row> = ColumnBase & {
  kind: 'text'
  /**
   * Long text, such as a message: in the table, the cell breaks onto more lines where the
   * table would otherwise be wider than its place, instead of keeping to one. It keeps a
   * least width: among more columns than fit, the table scrolls sideways. A card shows every
   * text whole either way.
   */
  wrap?: boolean
} & Shows<Row, string>

export type DataGridNumberColumn<Row> = ColumnBase & { kind: 'number' } & Shows<Row, number>

/** Its value is "YYYY-MM-DD". */
export type DataGridDateColumn<Row> = ColumnBase & { kind: 'date' } & Shows<Row, string>

/** Its value is an ISO date-time with its offset. It filters by the user's day. */
export type DataGridDateTimeColumn<Row> = ColumnBase & { kind: 'datetime' } & Shows<Row, string>

export type DataGridBooleanColumn<Row> = ColumnBase & { kind: 'boolean' } & Shows<Row, boolean>

export type DataGridEnumColumn<Row> = ColumnBase & {
  kind: 'enum'
  /** Every value the column has, in the order the filter offers them. */
  options: readonly DataGridOption[]
} & Shows<Row, string>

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
