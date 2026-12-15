import type { ComponentPropsWithRef, CSSProperties } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Grid.module.css'

export interface GridProps extends ComponentPropsWithRef<'div'> {
  /**
   * The most panels side by side, where the grid is wide enough for them at a phone's width
   * each; narrower, they stack.
   * @default 1
   */
  columns?: number
  /**
   * Without gaps, the panels sharing their borders as a Row's cells do: one rectangle however
   * they wrap, for panels that make up one thing. Nest it for columns of their own.
   */
  flush?: boolean
}

/**
 * Panels that belong together inside a page's part: a stack of them, such as a dialog's, or,
 * flush, one rectangle made of several. It does not lay out a page: a page is a RecordPage or a
 * ListPage, which place its panels and Sections. Visual order is the DOM's, so Tab moves through
 * the panels as they read.
 */
export function Grid({ columns = 1, flush, className, style, ...props }: GridProps) {
  return (
    <div
      data-slot="grid"
      data-flush={flush || undefined}
      {...props}
      className={cx(styles.root, className)}
      style={{ '--_columns': columns, ...style } as CSSProperties}
    />
  )
}
