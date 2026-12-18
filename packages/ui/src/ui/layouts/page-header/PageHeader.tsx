import { use, useEffect } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { headingLine } from '../../utils/headingLine'
import { PageTitleContext } from './context'
import styles from './PageHeader.module.css'

export interface PageHeaderProps extends Omit<ComponentPropsWithRef<'header'>, 'title'> {
  /** The page's <h1>. With one, the bar lines up with the content below it, as its heading. */
  title?: ReactNode
  /**
   * How the page's subject stands, beside the title: Badges, which wrap together as one group
   * where the bar is narrow.
   */
  status?: ReactNode
  /** Controls at the bar's end, such as a form's Save or an ActionGroup. */
  actions?: ReactNode
}

/**
 * The bar above the page's content: its items in a line, such as a trail and a title. A text
 * title is also told to what frames the page, through PageTitleContext. A page has one, and says
 * what goes in it and in what order; the bar fits it to the page's own width, in a narrow pane
 * on a large screen as on a phone: what does not fit beside the title wraps under it, the
 * status as one group and the actions as another.
 */
export function PageHeader({
  title,
  status,
  actions,
  className,
  children,
  ...props
}: PageHeaderProps) {
  const tellTitle = use(PageTitleContext)
  useEffect(() => {
    if (typeof title === 'string') tellTitle?.(title)
  }, [tellTitle, title])
  return (
    <header
      data-slot="page-header"
      data-titled={title ? '' : undefined}
      {...headingLine}
      {...props}
      className={cx(styles.root, className)}
    >
      {children}
      {title && <h1 className={styles.title}>{title}</h1>}
      {status && <div className={styles.status}>{status}</div>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
