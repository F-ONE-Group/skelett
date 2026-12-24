import { use } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { LayoutMessagesContext } from '../messages'
import { PageHeader } from '../page-header'
import styles from './RecordPage.module.css'

/** One value of a record's summary, under its name. */
export interface RecordSummaryItem {
  label: string
  value: ReactNode
}

export interface RecordPageProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** The record's name, as the page's heading. */
  title: ReactNode
  /** Where the record is, before its name: links to the pages above it. */
  trail?: ReactNode
  /** How the record stands, beside its name: Badges, apart from what is done to it. */
  status?: ReactNode
  /** What is done to the record as a whole, such as a form's Save or an ActionGroup. */
  actions?: ReactNode
  /** What has to be read before anything else, such as why the record was refused. */
  notice?: ReactNode
  /**
   * What the record comes to, in a line across the page above its panels, so a long record is
   * reviewed without scrolling through it: a few values, such as where it goes and its total.
   * Where the line is too narrow for them, the values wrap.
   */
  summary?: readonly RecordSummaryItem[]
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
  status,
  actions,
  notice,
  summary,
  aside,
  sections,
  className,
  children,
  ...props
}: RecordPageProps) {
  const messages = use(LayoutMessagesContext).recordPage
  return (
    <div data-slot="record-page" {...props} className={cx(styles.root, className)}>
      <PageHeader title={title} status={status} actions={actions}>
        {trail}
      </PageHeader>
      {notice && <div className={styles.notice}>{notice}</div>}
      {summary && summary.length > 0 && (
        <dl className={styles.summary}>
          {summary.map((item) => (
            <div key={item.label} className={styles.summaryItem}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className={styles.body}>
        <div className={styles.own}>{children}</div>
        {aside && (
          <aside className={styles.aside} aria-label={messages.context}>
            <div className={styles.context}>{aside}</div>
          </aside>
        )}
        {sections && <div className={styles.sections}>{sections}</div>}
      </div>
    </div>
  )
}
