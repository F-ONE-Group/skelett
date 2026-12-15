import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'
import { createContext, useContext } from 'react'
import { cx, mergeClassName } from '../../utils/classNames'
import { toggleStyleProps } from '../toggle/toggleStyle'
import type { ToggleSize, ToggleVariant } from '../toggle/toggleStyle'
import styles from './ToggleGroup.module.css'

export type ToggleGroupSpacing = 'joined' | 'spaced'

/** Appearance the group hands to its items; an item's own props win. */
const ToggleGroupContext = createContext<{ variant: ToggleVariant; size: ToggleSize }>({
  variant: 'ghost',
  size: 'md',
})

export interface ToggleGroupProps<
  Value extends string = string,
> extends BaseToggleGroup.Props<Value> {
  /**
   * Toggle variant for every item; an item's own variant prop wins.
   * @default 'ghost'
   */
  variant?: ToggleVariant
  /**
   * Toggle size for every item; an item's own size prop wins.
   * @default 'md'
   */
  size?: ToggleSize
  /**
   * joined: items share borders and only the group's outer corners are rounded.
   * spaced: items keep their own shape, separated by a small gap.
   * @default 'joined'
   */
  spacing?: ToggleGroupSpacing
}

/**
 * A styled Base UI toggle group. value is an array of the pressed items' values, also with
 * single selection. Give the group an accessible name such as aria-label.
 */
export function ToggleGroup<Value extends string = string>({
  variant = 'ghost',
  size = 'md',
  spacing = 'joined',
  className,
  children,
  ...props
}: ToggleGroupProps<Value>) {
  return (
    <BaseToggleGroup
      {...props}
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-spacing={spacing}
      className={mergeClassName(styles.root, className)}
    >
      <ToggleGroupContext value={{ variant, size }}>{children}</ToggleGroupContext>
    </BaseToggleGroup>
  )
}

export interface ToggleGroupItemProps<Value extends string = string> extends Omit<
  BaseToggle.Props<Value>,
  'value'
> {
  /** Identifies the item in the group's value array. */
  value: Value
  /** Overrides the group's variant for this item. */
  variant?: ToggleVariant
  /** Overrides the group's size for this item. */
  size?: ToggleSize
}

/** A Base UI toggle inside ToggleGroup, styled like Toggle. Icon-only items need an aria-label. */
export function ToggleGroupItem<Value extends string = string>({
  variant,
  size,
  className,
  ...props
}: ToggleGroupItemProps<Value>) {
  const group = useContext(ToggleGroupContext)
  const appearance = toggleStyleProps(
    'toggle-group-item',
    variant ?? group.variant,
    size ?? group.size,
  )

  return (
    <BaseToggle
      {...props}
      {...appearance}
      className={mergeClassName(cx(appearance.className, styles.item), className)}
    />
  )
}
