import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './StatusBar.module.css'

export type StatusBarProps = ComponentPropsWithRef<'footer'>

/**
 * The bar along the bottom of the app, as in an editor: small items in a line, such as what
 * the screens are scoped to. Put it after the PageContainer, so it stays in sight while the
 * page scrolls. A select inside it reads as its text until it is hovered or focused.
 */
export function StatusBar({ className, ...props }: StatusBarProps) {
  return <footer data-slot="status-bar" {...props} className={cx(styles.root, className)} />
}
