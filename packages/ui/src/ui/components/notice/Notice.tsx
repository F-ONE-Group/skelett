import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from '../Icons'
import type { Intent } from '../intent'
import styles from './Notice.module.css'

export interface NoticeProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** What it says, in a few words: "3 things to correct". */
  title: ReactNode
  /** @default 'info' */
  intent?: Extract<Intent, 'info' | 'success' | 'warning' | 'danger'>
  /** What to do about it, in a line or two. */
  children?: ReactNode
  /** What stands in place of the intent's icon, such as a ProgressRing of what is settled. */
  icon?: ReactNode
}

const icons = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleAlertIcon,
}

/**
 * What has to be read before anything else on a page, such as what is still open or why a
 * record was refused: for an archetype's notice slot. Status, not news: it stays while it is
 * true, where a toast says once what just happened.
 */
export function Notice({
  title,
  intent = 'info',
  icon,
  className,
  children,
  ...props
}: NoticeProps) {
  const Icon = icons[intent]
  return (
    <div
      data-slot="notice"
      role={intent === 'danger' ? 'alert' : 'status'}
      data-intent={intent}
      {...props}
      className={cx(styles.root, className)}
    >
      {icon ?? <Icon className={styles.icon} />}
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {children && <div className={styles.body}>{children}</div>}
      </div>
    </div>
  )
}
