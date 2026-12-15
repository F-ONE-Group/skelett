import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Skeleton.module.css'

export type SkeletonProps = ComponentPropsWithRef<'div'>

/**
 * Decorative placeholder for loading content, hidden from assistive technology by default.
 * Size it with className; set aria-busy on the loading region and announce the state there.
 */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      {...props}
      className={cx(styles.root, className)}
    />
  )
}
