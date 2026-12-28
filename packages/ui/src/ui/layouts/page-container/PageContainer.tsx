import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './PageContainer.module.css'

export interface PageContainerProps extends ComponentPropsWithRef<'div'> {
  /**
   * One small thing in the middle of its frame, such as a sign-in: a narrow column, centered
   * both ways. Where no column of a set height holds it, its frame is the nearest size
   * container, or the viewport. Set --page-container-width for another width than 24rem.
   */
  centered?: boolean
}

/**
 * What a page stands in: its gutter, and what scrolls it. Wrap a page's frame in it once, such
 * as a workspace's pane or the area beside a sidebar; the pages inside lay out their own
 * content, at the whole width unless --page-container-width gives a maximum.
 *
 * It takes the height its place has left and scrolls the page inside it, so what is above it
 * stays in sight. It is a column, so a
 * part of the page that says `flex: 1 1 0` fills what is left. The props apply to the element that
 * scrolls, className to the content inside it.
 */
export function PageContainer({ centered, className, children, ...props }: PageContainerProps) {
  return (
    <div
      data-slot="page-scroller"
      data-centered={centered || undefined}
      {...props}
      className={styles.scroller}
    >
      <div
        data-slot="page-container"
        data-centered={centered || undefined}
        className={cx(styles.root, className)}
      >
        {children}
      </div>
    </div>
  )
}
