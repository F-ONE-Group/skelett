import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Row.module.css'

export interface RowProps extends ComponentPropsWithRef<'div'> {
  /**
   * The columns' widths, one per child in order. A number is a share of the row: 2 is twice as
   * wide as 1. A string is any CSS track size, such as 'auto' for a button's own width. Rows in
   * a panel whose shares add up alike line their columns up, like a spreadsheet's.
   * @default equal shares
   */
  columns?: (number | string)[]
}

/**
 * Fields side by side, sharing the border between them, as cells in a spreadsheet; every field
 * fills its column and the row's height. Any framed element can be a cell, such as an outline
 * Button. The row's layout never changes with the screen: lay it out to fit its panel at the
 * narrowest, and let a Grid wrap the panels instead.
 */
export function Row({ columns, className, style, ...props }: RowProps) {
  const gridTemplateColumns = columns
    ?.map((column) => (typeof column === 'number' ? `minmax(0, ${column}fr)` : column))
    .join(' ')
  return (
    <div
      data-slot="row"
      {...props}
      className={cx(styles.root, className)}
      style={{ gridTemplateColumns, ...style }}
    />
  )
}
