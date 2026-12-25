import { Button as BaseButton } from '@base-ui/react/button'
import type { ComponentPropsWithRef } from 'react'
import { cx, mergeClassName } from '../../utils/classNames'
import type { Intent } from '../intent'
import styles from './Button.module.css'

export type ButtonVariant = 'solid' | 'soft' | 'outline' | 'ghost'
export type ButtonIntent = Intent
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonAppearance {
  /**
   * How much the button stands out: solid for the main action of its place, outline for
   * another beside it, ghost for one among content, such as an icon in a bar; soft is filled
   * with a tint of its intent.
   * @default 'solid'
   */
  variant?: ButtonVariant
  /**
   * Its colour family. @default 'accent' for solid and soft, 'neutral' for outline and ghost, so
   * a second action beside the main one is variant="outline" and no more.
   */
  intent?: ButtonIntent
  size?: ButtonSize
  /** Square appearance. Supply an accessible name for controls without visible text. */
  iconOnly?: boolean
}

/** Styling attributes only: native links keep their own semantics and behavior. */
// oxlint-disable-next-line react/only-export-components -- The shared appearance API lives with Button.
export function buttonStyleProps({
  variant = 'solid',
  intent = variant === 'solid' || variant === 'soft' ? 'accent' : 'neutral',
  size = 'md',
  iconOnly = false,
  className,
}: ButtonAppearance & { className?: string } = {}) {
  return {
    className: cx(styles.root, className),
    'data-slot': 'button',
    'data-variant': variant,
    'data-intent': intent,
    'data-size': size,
    'data-icon-only': iconOnly ? '' : undefined,
  } as const
}

type BaseButtonProps = ComponentPropsWithRef<typeof BaseButton>

export interface ButtonProps extends BaseButtonProps, ButtonAppearance {
  /**
   * Replaces the root element while preserving Button styles and behavior.
   * Accepts an element or a callback receiving prepared DOM props and { disabled }.
   * Custom components must forward the supplied props, children, and ref.
   * Children pass through unchanged; Button adds no internal content elements.
   * @example <Button render={<CustomButton />}>Save</Button>
   */
  render?: BaseButtonProps['render']
  /**
   * Whether the rendered root is a native <button>, including custom components
   * that ultimately render one. Set false for other elements to retain button
   * keyboard behavior. Use native links for navigation.
   * @default true
   */
  nativeButton?: BaseButtonProps['nativeButton']
  /**
   * Pending state: disables activation, keeps focus, and sets aria-busy.
   * Children still pass through unchanged; add a Spinner with data-icon to show progress.
   * @example <Button loading><Spinner data-icon="inline-start" /> Saving</Button>
   */
  loading?: boolean
}

/** A styled Base UI button. Use render and nativeButton for custom elements. */
export function Button({
  variant,
  intent,
  size,
  iconOnly,
  loading = false,
  disabled,
  focusableWhenDisabled,
  className,
  ...props
}: ButtonProps) {
  const { 'data-slot': slot, ...appearance } = buttonStyleProps({ variant, intent, size, iconOnly })

  return (
    <BaseButton
      // Parts that render a Button, such as DialogClose, keep their own data-slot.
      data-slot={slot}
      {...props}
      {...appearance}
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhenDisabled ?? loading}
      aria-busy={loading || props['aria-busy']}
      className={mergeClassName(appearance.className, className)}
    />
  )
}
