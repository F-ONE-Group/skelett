import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Timeline.module.css'

export type TimelineProps = ComponentPropsWithRef<'ol'>

/**
 * Steps in order along a line, such as the stops of a route: each a mark on the line, with its
 * panels or rows beside it. The steps keep apart, however tightly their panels are packed.
 */
export function Timeline({ className, ...props }: TimelineProps) {
  return <ol data-slot="timeline" {...props} className={cx(styles.root, className)} />
}

export interface TimelineStepProps extends Omit<ComponentPropsWithRef<'li'>, 'title'> {
  /**
   * The step's mark on the line, such as a number or an icon. Without one it is a minor step, with
   * a small hollow mark; consecutive minor steps share their borders, as rows in a panel do.
   */
  marker?: ReactNode
  /**
   * How the marker stands out, to tell kinds of steps apart at a glance.
   * @default 'outline'
   */
  markerStyle?: 'outline' | 'accent' | 'neutral' | 'soft'
  /**
   * How far the step got, read from its mark's stroke in place of markerStyle: one line to do, a
   * double line under way, filled when done. The mark takes the colour of the step's data-intent,
   * such as data-intent="warning" for a step running late.
   */
  progress?: 'todo' | 'underway' | 'done'
  /**
   * Names the step beside its mark, such as a place: "Leaving France". Its panels or items
   * follow under the name.
   */
  title?: ReactNode
  /** A line under the title, such as the town. */
  subtitle?: ReactNode
  /**
   * What is done with the step, at its end and level with its mark, such as an ActionMenu. It
   * is beside what the step holds, so it works while that is closed, as in a Disclosure.
   */
  action?: ReactNode
  /**
   * The step is a stretch between two others, such as a crossing: its title stands in a band
   * across the line.
   */
  band?: boolean
}

export function TimelineStep({
  marker,
  markerStyle = 'outline',
  progress,
  title,
  subtitle,
  action,
  band,
  className,
  children,
  ...props
}: TimelineStepProps) {
  const minor = marker === undefined
  return (
    <li
      data-slot="timeline-step"
      data-minor={minor || undefined}
      data-progress={progress}
      data-band={band || undefined}
      data-action={action ? '' : undefined}
      {...props}
      className={cx(styles.step, className)}
    >
      {minor ? (
        <span className={styles.minorMark} />
      ) : (
        <span className={styles.marker} data-style={markerStyle}>
          {marker}
        </span>
      )}
      <div className={styles.content}>
        {title && (
          <div className={styles.heading}>
            <span className={styles.title}>{title}</span>
            {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
          </div>
        )}
        {title && children ? <div className={styles.items}>{children}</div> : children}
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </li>
  )
}
