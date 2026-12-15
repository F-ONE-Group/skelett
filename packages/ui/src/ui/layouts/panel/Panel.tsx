import { use, useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { LevelContext } from '../level'
import styles from './Panel.module.css'

export interface PanelProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** Names the panel in its header bar, and to screen readers as a group. */
  title?: ReactNode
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
 * width; a Grid places panels side by side where they fit.
 */
export function Panel({ title, actions, wide, className, children, ...props }: PanelProps) {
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
            </Heading>
          )}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
      {children}
    </div>
  )
}
