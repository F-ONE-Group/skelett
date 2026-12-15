import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Spinner.module.css'

export type SpinnerProps = ComponentPropsWithRef<'span'>

/**
 * Decorative progress indicator, hidden from assistive technology by default.
 * Announce the pending state elsewhere, e.g. Button's loading prop sets aria-busy.
 * Inside a Button, mark its slot with data-icon like any other icon.
 */
export function Spinner({ className, ...props }: SpinnerProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="spinner"
      {...props}
      className={cx(styles.root, className)}
    />
  )
}
