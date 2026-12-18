import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { PageHeader } from '../page-header'
import styles from './ListPage.module.css'

export interface ListPageProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** What the page lists, as its heading. */
  title: ReactNode
  /** Where the list is, before its name: links to the pages above it. */
  trail?: ReactNode
  /** How the list stands, beside its name: Badges. */
  status?: ReactNode
  /** What is done from the list, such as adding a row. */
  actions?: ReactNode
  /**
   * What has to be read before the list, across the page: a Notice, such as why the list is
   * empty for now. It is not a panel: what narrows the list or sums it up goes in lead.
   */
  notice?: ReactNode
  /** Panels that lead into the list: what narrows it, such as a span of days, or what it comes to. */
  lead?: ReactNode
  /**
   * Takes the whole width of its frame, without a maximum: for a desk's tool that uses every
   * pixel it gets, such as a planning board over time.
   */
  wide?: boolean
  /** The one thing the page is for, which scrolls inside itself: a DataGrid, a map. */
  children?: ReactNode
}

/**
 * The page of many rows: its name and actions, what narrows the rows or sums them up, and the list itself,
 * which takes the height the page has left and scrolls inside it, so the heading and the
 * list's own header stay in sight. Where the screen is short, or what leads into the list is
 * tall, the list keeps most of the screen and the page scrolls to it.
 */
export function ListPage({
  title,
  trail,
  status,
  actions,
  notice,
  lead,
  wide,
  className,
  children,
  ...props
}: ListPageProps) {
  return (
    <div
      data-slot="list-page"
      data-wide={wide || undefined}
      {...props}
      className={cx(styles.root, className)}
    >
      <PageHeader title={title} status={status} actions={actions}>
        {trail}
      </PageHeader>
      {notice && <div className={styles.notice}>{notice}</div>}
      {lead && <div className={styles.lead}>{lead}</div>}
      <div className={styles.list}>{children}</div>
    </div>
  )
}
