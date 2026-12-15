import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { mergeClassName } from '../../utils/classNames'
import { toggleStyleProps } from './toggleStyle'
import type { ToggleSize, ToggleVariant } from './toggleStyle'

export type { ToggleSize, ToggleVariant } from './toggleStyle'

export interface ToggleProps<Value extends string = string> extends BaseToggle.Props<Value> {
  /**
   * ghost is transparent at rest; outline adds an input border and a small shadow.
   * @default 'ghost'
   */
  variant?: ToggleVariant
  /**
   * Height, which is also the minimum width, so icon-only toggles are square.
   * @default 'md'
   */
  size?: ToggleSize
}

/**
 * A styled Base UI two-state button; aria-pressed and data-pressed reflect its state.
 * Icon-only toggles need an aria-label. Mark consumer icons with data-icon.
 */
export function Toggle<Value extends string = string>({
  variant,
  size,
  className,
  ...props
}: ToggleProps<Value>) {
  const appearance = toggleStyleProps('toggle', variant, size)

  return (
    <BaseToggle
      {...props}
      {...appearance}
      className={mergeClassName(appearance.className, className)}
    />
  )
}
