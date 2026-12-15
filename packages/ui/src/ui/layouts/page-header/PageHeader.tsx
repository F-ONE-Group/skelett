import { use, useEffect } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { PageTitleContext } from './context'
import styles from './PageHeader.module.css'

export interface PageHeaderProps extends Omit<ComponentPropsWithRef<'header'>, 'title'> {
  /** The page's <h1>. With one, the bar lines up with the content below it, as its heading. */
  title?: ReactNode
  /** Controls at the bar's end, such as a form's Save. */
  actions?: ReactNode
}

/**
 * The bar above the page's content: its items in a line, such as a trail and a title. A text
 * title is also told to what frames the page, through PageTitleContext.
 */
export function PageHeader({ title, actions, className, children, ...props }: PageHeaderProps) {
  const tellTitle = use(PageTitleContext)
  useEffect(() => {
    if (typeof title === 'string') tellTitle?.(title)
  }, [tellTitle, title])
  return (
    <header
      data-slot="page-header"
      data-titled={title ? '' : undefined}
      {...props}
      className={cx(styles.root, className)}
    >
      {children}
      {title && <h1 className={styles.title}>{title}</h1>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
