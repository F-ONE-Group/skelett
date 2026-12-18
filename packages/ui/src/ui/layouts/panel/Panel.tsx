import { use, useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { LevelContext } from '../level'
import { StateLines } from '../state-lines'
import type { StateLinesProps } from '../state-lines'
import styles from './Panel.module.css'

export interface PanelProps extends Omit<ComponentPropsWithRef<'div'>, 'title'>, StateLinesProps {
  /** Names the panel in its header bar, and to screen readers as a group. */
  title?: ReactNode
  /** A number beside the title, such as how many items the panel holds: 0 says it is empty. */
  count?: number
  /** Controls at the header's end, such as an add or remove button. */
  actions?: ReactNode
  /**
   * Its content needs more room than one column of a page gives, such as a letter's text: where
   * panels fill a page's columns, it takes all of them.
   */
  wide?: boolean
}

/**
 * The base container: fields, alone or in Rows, stacked so they share their borders, under an
 * optional header bar. Fields always go in a panel, and a panel holds only fields and rows. Its
 * layout never changes with the screen, so design it to look right at its narrowest, a phone's
 * width; a Grid places panels side by side where they fit. A panel with nothing in it is one
 * line: its header, with its count and what adds to it. What it says besides, its hint, that
 * it is loading or why it could not be read, are lines of their own, so none is taken for an
 * empty result.
 */
export function Panel({
  title,
  count,
  actions,
  wide,
  hint,
  loading,
  error,
  className,
  children,
  ...props
}: PanelProps) {
  const level = use(LevelContext)
  const titleId = useId()
  const Heading = `h${Math.min(level, 6)}` as 'h2'
  return (
    <div
      data-slot="panel"
      role="group"
      aria-labelledby={title ? titleId : undefined}
      data-wide={wide || undefined}
      {...props}
      className={cx(styles.root, className)}
    >
      {(title || actions) && (
        <div className={styles.header}>
          {title && (
            <Heading id={titleId} className={styles.title}>
              {title}
              {/* The space keeps the count a separate word in the panel's accessible name. */}
              {count !== undefined && (
                <>
                  {' '}
                  <span className={styles.count}>{count}</span>
                </>
              )}
            </Heading>
          )}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
      <StateLines framed hint={hint} loading={loading} error={error} />
      {children}
    </div>
  )
}
