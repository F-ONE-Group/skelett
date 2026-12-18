import { Children } from 'react'
import { Panel } from '../panel'
import type { PanelProps } from '../panel'
import styles from './TablePanel.module.css'

export type TablePanelProps = PanelProps

/**
 * The panel for a table that is read in one column of a page, such as what a statement comes to:
 * a SummaryTable under the panel's header bar, framed as a panel's fields are. At a column's
 * width the table stacks its rows where its columns do not fit. With no table, the panel is its
 * header alone.
 */
export function TablePanel({ children, ...props }: TablePanelProps) {
  return (
    <Panel {...props}>
      {Children.toArray(children).length > 0 && <div className={styles.body}>{children}</div>}
    </Panel>
  )
}
