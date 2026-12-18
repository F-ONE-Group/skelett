import type { ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { Inspector } from '../inspector'
import type { InspectorProps } from '../inspector'
import { PageHeader } from '../page-header'
import styles from './InspectorPage.module.css'

export interface InspectorPageProps extends Omit<InspectorProps, 'title' | 'fill'> {
  /** What is checked, as the page's heading. */
  title: ReactNode
  /** Where it was opened from, before its name: links to the pages above it. */
  trail?: ReactNode
  /** How it stands, beside its name: Badges. */
  status?: ReactNode
  /** What is done to it as a whole, such as an ActionGroup. */
  actions?: ReactNode
  /** What has to be read before anything else: a Notice. */
  notice?: ReactNode
}

/**
 * The page of one task that is checking fields against their source, on a page of its own:
 * its name and actions, and an Inspector that fills what the page has left, each side
 * scrolling by itself. Within a record or a step that is more than the check, the Inspector
 * goes in that page instead.
 */
export function InspectorPage({
  title,
  trail,
  status,
  actions,
  notice,
  className,
  ...inspector
}: InspectorPageProps) {
  return (
    <div data-slot="inspector-page" className={cx(styles.root, className)}>
      <PageHeader title={title} status={status} actions={actions}>
        {trail}
      </PageHeader>
      {notice && <div className={styles.notice}>{notice}</div>}
      <Inspector fill {...inspector} />
    </div>
  )
}
