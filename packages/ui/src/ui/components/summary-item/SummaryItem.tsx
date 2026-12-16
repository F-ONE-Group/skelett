import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { ChevronRightIcon } from '../Icons'
import type { Intent } from '../intent'
import styles from './SummaryItem.module.css'

export interface SummaryItemProps extends Omit<ComponentPropsWithRef<'button'>, 'title'> {
  /** Leads the item: what kind of thing it is. */
  icon?: ReactNode
  title: ReactNode
  /** What it is, in a line. */
  description?: ReactNode
  /** Under the line, such as the forms that would do. */
  detail?: ReactNode
  /** Where it stands, at the item's end: a Badge. */
  status?: ReactNode
  /**
   * The colour of the item's frame and icon, as of the step it is: warning for what is left to
   * do, success for what is settled.
   * @default 'neutral'
   */
  intent?: Intent
  /** Not needed: shown faint, still to be opened. */
  muted?: boolean
}

/**
 * One thing a record needs, summed up in a line, that opens where it is settled, such as a
 * Sheet: its icon, its name and what it is, and where it stands. A list of them goes in a
 * TimelineStep or a Section, one under the other. Its whole face is one button, so a phone
 * taps it anywhere.
 */
export function SummaryItem({
  icon,
  title,
  description,
  detail,
  status,
  intent = 'neutral',
  muted,
  type = 'button',
  className,
  ...props
}: SummaryItemProps) {
  return (
    <button
      data-slot="summary-item"
      type={type}
      data-intent={intent}
      data-muted={muted || undefined}
      {...props}
      className={cx(styles.root, className)}
    >
      {icon && <span className={styles.icon}>{icon}</span>}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {description && <span className={styles.description}>{description}</span>}
        {detail && <span className={styles.detail}>{detail}</span>}
      </span>
      <span className={styles.end}>
        {status}
        <ChevronRightIcon className={styles.chevron} />
      </span>
    </button>
  )
}
