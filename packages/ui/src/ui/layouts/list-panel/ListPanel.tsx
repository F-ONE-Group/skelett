import { Children } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { Panel } from '../panel'
import type { PanelProps } from '../panel'
import styles from './ListPanel.module.css'

export interface ListPanelProps extends PanelProps {
  /**
   * Shown in a framed line while the list has no items. Without it, an empty list is its
   * header alone: say how many it holds as count, and what it is for as hint.
   */
  emptyText?: ReactNode
  /** Below the items, such as a total: rows or fields, as in a Panel. */
  footer?: ReactNode
}

/**
 * The panel for a list of like items, such as an order's services: ListItems under a header bar,
 * then an optional footer, such as a total. An add button goes in the Panel's actions.
 */
export function ListPanel({ emptyText, footer, children, ...props }: ListPanelProps) {
  const empty = Children.toArray(children).length === 0
  return (
    <Panel {...props}>
      {empty && emptyText ? <p className={styles.empty}>{emptyText}</p> : children}
      {footer}
    </Panel>
  )
}

export interface ListItemProps extends ComponentPropsWithRef<'div'> {
  /** Beside the rows and as tall as the item, such as a menu button. */
  action?: ReactNode
}

/**
 * One item of a ListPanel: its rows, stacked as in a Panel, and an action beside them, whose
 * column lines up through the list.
 */
export function ListItem({ action, className, children, ...props }: ListItemProps) {
  return (
    <div data-slot="list-item" {...props} className={cx(styles.item, className)}>
      <div className={styles.content}>{children}</div>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  )
}
