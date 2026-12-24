import { use } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import type { Intent } from '../intent'
import { ComponentMessagesContext } from '../messages'
import styles from './ProgressRing.module.css'

export interface ProgressRingProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** How many are done. */
  done: number
  /** How many there are. */
  total: number
  /** What it counts, for a screen reader: "Formalities settled". */
  label: string
  /**
   * The ring's color. Left out, it is the accent until everything is done, and success then.
   */
  intent?: Intent
  /** What stands in its middle. @default "{done}/{total}" */
  children?: ReactNode
}

const radius = 22
const circumference = 2 * Math.PI * radius

/**
 * How far along something is, as a ring that fills and the count in its middle: how many of the
 * things a record needs are settled. Beside a heading that says it in words, such as in a Notice.
 */
export function ProgressRing({
  done,
  total,
  label,
  intent,
  className,
  children,
  ...props
}: ProgressRingProps) {
  const messages = use(ComponentMessagesContext).progressRing
  const share = total > 0 ? Math.min(Math.max(done / total, 0), 1) : 0
  return (
    <div
      data-slot="progress-ring"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(Math.max(done, 0), total)}
      aria-valuetext={messages.value(done, total)}
      data-intent={intent ?? (total > 0 && done >= total ? 'success' : 'accent')}
      {...props}
      className={cx(styles.root, className)}
    >
      <svg viewBox="0 0 56 56" className={styles.ring} aria-hidden="true" focusable="false">
        <circle cx="28" cy="28" r={radius} className={styles.track} />
        <circle
          cx="28"
          cy="28"
          r={radius}
          className={styles.bar}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - share)}
        />
      </svg>
      <span className={styles.count} aria-hidden="true">
        {children ?? `${done}/${total}`}
      </span>
    </div>
  )
}
