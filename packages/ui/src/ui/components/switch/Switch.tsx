import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { mergeClassName } from '../../utils/classNames'
import type { Intent } from '../intent'
import styles from './Switch.module.css'

export type SwitchSize = 'sm' | 'md'
export type SwitchIntent = Intent

export interface SwitchProps extends BaseSwitch.Root.Props {
  /** @default 'md' */
  size?: SwitchSize
  /**
   * Color family of the checked track; the unchecked track stays neutral.
   * @default 'accent'
   */
  intent?: SwitchIntent
}

/**
 * A styled Base UI switch that renders its own thumb. The root is a <span> beside a hidden
 * <input>: label it with a wrapping <label> or Base UI's Field.Label. For a sibling
 * <label htmlFor>, render a native button with nativeButton and render={<button />}.
 */
export function Switch({ size = 'md', intent = 'accent', className, ...props }: SwitchProps) {
  return (
    <BaseSwitch.Root
      {...props}
      data-slot="switch"
      data-size={size}
      data-intent={intent}
      className={mergeClassName(styles.root, className)}
    >
      <BaseSwitch.Thumb data-slot="switch-thumb" className={styles.thumb} />
    </BaseSwitch.Root>
  )
}
