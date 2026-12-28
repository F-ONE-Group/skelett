import { Children, use, useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { headingLine } from '../../utils/headingLine'
import { LevelContext } from '../level'
import { StateLines } from '../state-lines'
import type { StateLinesProps } from '../state-lines'
import styles from './Section.module.css'

export interface SectionProps
  extends Omit<ComponentPropsWithRef<'section'>, 'title'>, StateLinesProps {
  /** Names the section, as a heading over it and to screen readers as a region. */
  title: ReactNode
  /** A number beside the title, such as how many items the section holds. */
  count?: number
  /** Controls at the heading's end, such as an Add button. */
  actions?: ReactNode
}

/**
 * A part of a page under its own heading, for what is long or wide: a list of the record's
 * related rows, a route's stops, a table. It is a white frame on the page's grey, as wide as its
 * page gives it. Below the heading its panels stand one under the other, each as wide as the
 * section, as is anything else in it. With nothing in it, it is its heading alone, with its count and what
 * adds to it; its hint,
 * that it is loading and why it could not be read are lines of their own under the heading.
 */
export function Section({
  title,
  count,
  actions,
  hint,
  loading,
  error,
  className,
  children,
  ...props
}: SectionProps) {
  const level = use(LevelContext)
  const titleId = useId()
  const Heading = `h${Math.min(level, 6)}` as 'h2'
  const holdsNothing = Children.toArray(children).length === 0
  return (
    <section
      data-slot="section"
      aria-labelledby={titleId}
      {...props}
      className={cx(styles.root, className)}
    >
      <div {...headingLine} className={styles.header}>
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
      <StateLines hint={hint} loading={loading} error={error} />
      {!holdsNothing && (
        <LevelContext value={level + 1}>
          <div className={styles.content}>{children}</div>
        </LevelContext>
      )}
    </section>
  )
}
