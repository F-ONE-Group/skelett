import { use, useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { LevelContext } from '../level'
import styles from './Section.module.css'

export interface SectionProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** Names the section, as a heading over it and to screen readers as a region. */
  title: ReactNode
  /** A number beside the title, such as how many items the section holds. */
  count?: number
  /** Controls at the heading's end, such as an Add button. */
  actions?: ReactNode
}

/**
 * A part of a page under its own heading, for what is long or wide: a list of the record's
 * related rows, a route's stops, a table. It takes the whole width its page gives it. Below the
 * heading its panels fill the page's columns, and anything else is as wide as the section.
 */
export function Section({ title, count, actions, className, children, ...props }: SectionProps) {
  const level = use(LevelContext)
  const titleId = useId()
  const Heading = `h${Math.min(level, 6)}` as 'h2'
  return (
    <section
      data-slot="section"
      aria-labelledby={titleId}
      {...props}
      className={cx(styles.root, className)}
    >
      <div className={styles.header}>
        <Heading id={titleId} className={styles.title}>
          {title}
          {/* The space keeps the count a separate word in the section's accessible name. */}
          {count !== undefined && (
            <>
              {' '}
              <span className={styles.count}>{count}</span>
            </>
          )}
        </Heading>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      <LevelContext value={level + 1}>
        <div className={styles.content}>{children}</div>
      </LevelContext>
    </section>
  )
}
