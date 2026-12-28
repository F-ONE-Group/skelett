import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import type { Intent } from '../intent'
import styles from './Badge.module.css'

export type BadgeVariant = 'solid' | 'soft' | 'outline'
export type BadgeIntent = Intent

/** Passed to render callbacks; useRender also reflects it as data-variant and data-intent. */
export type BadgeState = {
  variant: BadgeVariant
  intent: BadgeIntent
}

export interface BadgeProps extends useRender.ComponentProps<'span', BadgeState> {
  /**
   * How it is filled as a link or a button; without either it has no fill.
   * @default 'solid'
   */
  variant?: BadgeVariant
  /** @default 'accent' */
  intent?: BadgeIntent
  /**
   * Replaces the default <span>, e.g. with a link or button, which then get hover and focus styles.
   * Accepts an element or a callback receiving prepared props and { variant, intent }.
   * @example <Badge render={<a href="/transports?status=delayed" />}>Delayed</Badge>
   */
  render?: useRender.ComponentProps<'span', BadgeState>['render']
}

// Declared outside the literal argument: React's prop types don't list data attributes.
const defaultProps = { className: styles.root, 'data-slot': 'badge' }

/**
 * How a thing stands, in a word: a small square in the intent's color before it, hollow where
 * the intent is neutral. Rendered as a link or a button it is filled as its variant says, since
 * it can be pressed. Mark direct child icons with data-icon: one takes the square's place.
 */
export function Badge({ variant = 'solid', intent = 'accent', render, ...props }: BadgeProps) {
  return useRender({
    defaultTagName: 'span',
    render,
    state: { variant, intent },
    props: mergeProps<'span'>(defaultProps, props),
  })
}
