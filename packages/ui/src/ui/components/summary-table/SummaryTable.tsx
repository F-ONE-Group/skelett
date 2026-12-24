import { use } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { ComponentMessagesContext } from '../messages'
import styles from './SummaryTable.module.css'

export interface SummaryTableColumn<Row> {
  /** Tells the column from the others, and names its cell in a total. */
  id: string
  /** The column's name, which also labels its value where the rows are stacked. */
  header: string
  /** What the row has in this column. */
  cell: (row: Row) => ReactNode
  /** A number or an amount: at the column's end, in figures of one width. */
  numeric?: boolean
}

export interface SummaryTableTotal {
  /** What the line sums up, in the first column: "Total". */
  label: ReactNode
  /** What it comes to in each column that has a total, by the column's id. */
  cells: Record<string, ReactNode>
}

export interface SummaryTableProps<Row> {
  /** Names the table to assistive technology, such as "Totals by month". */
  label: string
  rows: readonly Row[]
  /** The row's stable key, such as its id. */
  rowKey: (row: Row) => string
  /** The columns, the first naming the row. */
  columns: readonly SummaryTableColumn<Row>[]
  /** What is done with a row, at its end: an ActionMenu, or a link. */
  actions?: (row: Row) => ReactNode
  /** Lines under the rows that sum them up. */
  totals?: readonly SummaryTableTotal[]
  className?: string
}

/**
 * Rows to read, such as the lines of a statement: every one in sight, with no sorting, searching
 * or paging, an optional action at each row's end and totals under them. For rows a person
 * explores, a DataGrid; for rows they edit, a ListPanel. Where it is too narrow for its columns
 * beside each other, each row is stacked: its first column leads it, and every other value
 * follows on a line of its own under its column's name, so nothing scrolls sideways. The more
 * columns, the sooner it stacks.
 */
export function SummaryTable<Row>({
  label,
  rows,
  rowKey,
  columns,
  actions,
  totals = [],
  className,
}: SummaryTableProps<Row>) {
  const messages = use(ComponentMessagesContext).summaryTable
  const [first, ...others] = columns
  if (!first) return null
  return (
    <div
      data-slot="summary-table"
      className={cx(styles.root, className)}
      style={{ '--_columns': columns.length + (actions ? 1 : 0) } as CSSProperties}
    >
      <div className={styles.measure}>
        <table className={styles.table} aria-label={label}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.id} scope="col" data-numeric={column.numeric || undefined}>
                  {column.header}
                </th>
              ))}
              {actions && (
                <th scope="col">
                  <span className={styles.visuallyHidden}>{messages.actions}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                <th scope="row" data-numeric={first.numeric || undefined}>
                  {first.cell(row)}
                </th>
                {others.map((column) => (
                  <td
                    key={column.id}
                    data-label={column.header}
                    data-numeric={column.numeric || undefined}
                  >
                    {column.cell(row)}
                  </td>
                ))}
                {actions && <td className={styles.actions}>{actions(row)}</td>}
              </tr>
            ))}
          </tbody>
          {totals.length > 0 && (
            <tfoot>
              {totals.map((total, index) => (
                <tr key={index}>
                  <th scope="row">{total.label}</th>
                  {others.map((column) => {
                    const value = total.cells[column.id]
                    return (
                      // A column without a total keeps its place in the line, and none in a stack.
                      <td
                        key={column.id}
                        data-label={column.header}
                        data-numeric={column.numeric || undefined}
                        data-blank={value === undefined || value === null ? '' : undefined}
                      >
                        {value}
                      </td>
                    )
                  })}
                  {actions && <td data-blank="" />}
                </tr>
              ))}
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
