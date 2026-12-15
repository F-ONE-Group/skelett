import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { PageHeader } from '../page-header'
import styles from './RecordPage.module.css'

export interface RecordPageProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** The record's name, as the page's heading. */
  title: ReactNode
  /** Where the record is, before its name: links to the pages above it. */
  trail?: ReactNode
  /** What is done to the record as a whole, such as a form's Save. */
  actions?: ReactNode
  /** What has to be read before anything else, such as why the record was refused. */
  notice?: ReactNode
  /**
   * Panels that give the record its context without being it: what is known about it, where it
   * came from, what is linked to it. They stay in sight beside the record where there is room.
   */
  aside?: ReactNode
  /**
   * What is long or wide, each a Section: the record's related rows, a route's stops. They
   * follow the record's own panels at the width those take.
   */
  sections?: ReactNode
  /** The record's own panels, the first the most important. */
  children?: ReactNode
}

/**
 * The page of one record: its name and actions, its own panels, the context beside them and its
 * sections below. A page says what each part is, and this decides where it goes at each width:
 * the panels fill as many columns as fit, top to bottom then across, each as wide as the
 * others, so every panel on the page stands on the same columns. Wide, the context is the last
 * of those columns, and stays in sight while the page scrolls; narrower, it follows the
 * record's panels.
 */
export function RecordPage({
  title,
  trail,
  actions,
  notice,
  aside,
  sections,
  className,
  children,
  ...props
}: RecordPageProps) {
  return (
    <div data-slot="record-page" {...props} className={cx(styles.root, className)}>
      <PageHeader title={title} actions={actions}>
        {trail}
      </PageHeader>
      {notice && <div className={styles.notice}>{notice}</div>}
      <div className={styles.body}>
        <div className={styles.own}>{children}</div>
        {aside && (
          <aside className={styles.aside} aria-label="Context">
            <div className={styles.context}>{aside}</div>
          </aside>
        )}
        {sections && <div className={styles.sections}>{sections}</div>}
      </div>
    </div>
  )
}
