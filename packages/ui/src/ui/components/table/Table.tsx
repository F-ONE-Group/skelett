import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Table.module.css'

export interface TableProps extends ComponentPropsWithRef<'table'> {
  /**
   * Accessible name for the scroll container. When set, the container becomes a focusable
   * region (role="region", tabIndex 0) so keyboard users can scroll an overflowing table in
   * every browser. Without it, keyboard scrolling relies on the browser.
   * @example <Table regionLabel="Shipments">…</Table>
   */
  regionLabel?: string
}

/**
 * A data table inside a horizontal scroll container. Props, className, and ref apply to the
 * <table>; the container keeps wide tables from overflowing the layout.
 */
export function Table({ regionLabel, className, ...props }: TableProps) {
  const region = Boolean(regionLabel)

  return (
    <div
      data-slot="table-container"
      role={region ? 'region' : undefined}
      aria-label={region ? regionLabel : undefined}
      tabIndex={region ? 0 : undefined}
      className={styles.container}
    >
      <table data-slot="table" {...props} className={cx(styles.table, className)} />
    </div>
  )
}

export type TableHeaderProps = ComponentPropsWithRef<'thead'>

export function TableHeader({ className, ...props }: TableHeaderProps) {
  return <thead data-slot="table-header" {...props} className={cx(styles.header, className)} />
}

export type TableBodyProps = ComponentPropsWithRef<'tbody'>

export function TableBody({ className, ...props }: TableBodyProps) {
  return <tbody data-slot="table-body" {...props} className={cx(styles.body, className)} />
}

export type TableFooterProps = ComponentPropsWithRef<'tfoot'>

/** Summary rows, such as totals, on a subtle background. */
export function TableFooter({ className, ...props }: TableFooterProps) {
  return <tfoot data-slot="table-footer" {...props} className={cx(styles.footer, className)} />
}

export interface TableRowProps extends ComponentPropsWithRef<'tr'> {
  /**
   * Highlights the row and sets data-selected. Visual only: convey selection to assistive
   * technology too, e.g. with a checked checkbox in the row.
   */
  selected?: boolean
}

/** A row with a divider and hover highlight. */
export function TableRow({ selected = false, className, ...props }: TableRowProps) {
  return (
    <tr
      data-slot="table-row"
      data-selected={selected ? '' : undefined}
      {...props}
      className={cx(styles.row, className)}
    />
  )
}

export type TableHeadProps = ComponentPropsWithRef<'th'>

/** A header cell. Add scope="row" for row headers in the body. */
export function TableHead({ className, ...props }: TableHeadProps) {
  return <th data-slot="table-head" {...props} className={cx(styles.head, className)} />
}

export type TableCellProps = ComponentPropsWithRef<'td'>

export function TableCell({ className, ...props }: TableCellProps) {
  return <td data-slot="table-cell" {...props} className={cx(styles.cell, className)} />
}

export type TableCaptionProps = ComponentPropsWithRef<'caption'>

/** Names the table for assistive technology; shown below it. */
export function TableCaption({ className, ...props }: TableCaptionProps) {
  return <caption data-slot="table-caption" {...props} className={cx(styles.caption, className)} />
}
