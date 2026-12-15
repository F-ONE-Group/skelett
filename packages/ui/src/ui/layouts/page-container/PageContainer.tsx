import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './PageContainer.module.css'

export interface PageContainerProps extends ComponentPropsWithRef<'div'> {
  /**
   * Spans the whole width of its frame, without a maximum: for a desktop tool whose
   * content uses every pixel it gets, such as a planning board over time.
   */
  wide?: boolean
  /**
   * One small thing in the middle of its frame, such as a sign-in: a narrow column, centered
   * both ways. Where no column of a set height holds it, its frame is the nearest size
   * container, or the viewport. Set --page-container-width for another width than 24rem.
   */
  centered?: boolean
}

/**
 * The page's content, centered at a readable width with gutters that grow with the viewport.
 * Wrap a page's frame in it once, such as a workspace's pane or the area beside a sidebar; pages
 * inside then only lay out their own content.
 * Set --page-container-width from your stylesheet for another maximum width.
 *
 * It takes the height its place has left and scrolls the page inside it, so what is above it
 * stays in sight, and a Grid that fills gets a height to fill. The props apply to the element
 * that scrolls, className to the content inside it.
 */
export function PageContainer({
  wide,
  centered,
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <div
      data-slot="page-scroller"
      data-centered={centered || undefined}
      {...props}
      className={styles.scroller}
    >
      <div
        data-slot="page-container"
        data-wide={wide || undefined}
        data-centered={centered || undefined}
        className={cx(styles.root, className)}
      >
        {children}
      </div>
    </div>
  )
}
