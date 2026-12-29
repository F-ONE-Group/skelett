import { PageHeader } from '@f-one/skelett'
import type { ReactNode } from 'react'
import styles from './ListPage.module.css'

interface ListPageProps {
  title: string
  actions?: ReactNode
  /** What is waiting beside the list, over it. */
  lead?: ReactNode
  /** The list, which takes the height that is left and scrolls inside it. */
  children: ReactNode
}

/** A page for finding records: the list is what people come for, so it gets all the room. */
export function ListPage({ title, actions, lead, children }: ListPageProps) {
  return (
    <div className={styles.root}>
      <PageHeader title={title} actions={actions} />
      <div className={styles.lead}>{lead}</div>
      <div className={styles.list}>{children}</div>
    </div>
  )
}
