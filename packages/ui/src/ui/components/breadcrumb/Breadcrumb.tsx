import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { use } from 'react'
import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import { ChevronRightIcon, MoreHorizontalIcon } from '../Icons'
import { ComponentMessagesContext } from '../messages'
import styles from './Breadcrumb.module.css'

export type BreadcrumbProps = ComponentPropsWithRef<'nav'>

/**
 * Navigation landmark for the trail, named by the messages' breadcrumb.label unless aria-label
 * is given.
 */
export function Breadcrumb(props: BreadcrumbProps) {
  const messages = use(ComponentMessagesContext).breadcrumb
  return <nav aria-label={messages.label} data-slot="breadcrumb" {...props} />
}

export type BreadcrumbListProps = ComponentPropsWithRef<'ol'>

/** The ordered trail; items wrap onto further lines when space runs out. */
export function BreadcrumbList({ className, ...props }: BreadcrumbListProps) {
  return <ol data-slot="breadcrumb-list" {...props} className={cx(styles.list, className)} />
}

export type BreadcrumbItemProps = ComponentPropsWithRef<'li'>

export function BreadcrumbItem({ className, ...props }: BreadcrumbItemProps) {
  return <li data-slot="breadcrumb-item" {...props} className={cx(styles.item, className)} />
}

export interface BreadcrumbLinkProps extends useRender.ComponentProps<'a'> {
  /**
   * Replaces the default <a>, e.g. with a router link. Custom components must forward
   * the supplied props, children, and ref.
   * @example <BreadcrumbLink render={<RouterLink to="/depots" />}>Depots</BreadcrumbLink>
   */
  render?: useRender.ComponentProps<'a'>['render']
}

// Declared outside the literal argument: React's prop types don't list data attributes.
const linkProps = { className: styles.link, 'data-slot': 'breadcrumb-link' }

/** A link to an ancestor page. A link to the current page takes aria-current="page". */
export function BreadcrumbLink({ render, ...props }: BreadcrumbLinkProps) {
  return useRender({ defaultTagName: 'a', render, props: mergeProps<'a'>(linkProps, props) })
}

export type BreadcrumbPageProps = ComponentPropsWithRef<'span'>

/**
 * The current page as plain text with aria-current="page". Unlike shadcn, it has no
 * role="link": it cannot be focused or followed, so announcing a disabled link would mislead.
 */
export function BreadcrumbPage({ className, ...props }: BreadcrumbPageProps) {
  return (
    <span
      aria-current="page"
      data-slot="breadcrumb-page"
      {...props}
      className={cx(styles.page, className)}
    />
  )
}

export type BreadcrumbSeparatorProps = ComponentPropsWithRef<'li'>

/**
 * Decorative divider between items, hidden from assistive technology. Defaults to a chevron
 * that mirrors in right-to-left text; custom icon children need data-icon for sizing.
 */
export function BreadcrumbSeparator({ children, className, ...props }: BreadcrumbSeparatorProps) {
  return (
    <li
      role="presentation"
      aria-hidden="true"
      data-slot="breadcrumb-separator"
      {...props}
      className={cx(styles.separator, className)}
    >
      {children ?? <ChevronRightIcon className={styles.chevron} />}
    </li>
  )
}

export type BreadcrumbEllipsisProps = ComponentPropsWithRef<'span'>

/**
 * Marks collapsed items. Decorative and hidden from assistive technology: as the child of a
 * menu trigger, name the trigger itself, e.g. aria-label="Show hidden locations".
 */
export function BreadcrumbEllipsis({ className, ...props }: BreadcrumbEllipsisProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="breadcrumb-ellipsis"
      {...props}
      className={cx(styles.ellipsis, className)}
    >
      <MoreHorizontalIcon className={styles.ellipsisIcon} />
    </span>
  )
}
