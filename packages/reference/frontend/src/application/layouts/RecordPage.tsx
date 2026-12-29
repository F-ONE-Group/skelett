import { PageHeader } from '@f-one/skelett'
import type { ReactNode } from 'react'
import styles from './RecordPage.module.css'

interface RecordPageProps {
  title: ReactNode
  /** The links to the pages above it. */
  trail?: ReactNode
  actions?: ReactNode
  /** What happened to the record, which is read beside it. */
  aside?: ReactNode
  /** The record's own panels, in the order they are read. */
  children: ReactNode
}

/** A page for one record: what it is on the left, what happened to it on the right. */
export function RecordPage({ title, trail, actions, aside, children }: RecordPageProps) {
  return (
    <div className={styles.root}>
      <PageHeader title={title} actions={actions}>
        {trail}
      </PageHeader>
      <div className={styles.body}>
        <div className={styles.record}>{children}</div>
        {aside}
      </div>
    </div>
  )
}
