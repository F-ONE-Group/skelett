import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Card.module.css'

export type CardProps = ComponentPropsWithRef<'div'>

/** A bordered panel that stacks a header, content, and footer. */
export function Card({ className, ...props }: CardProps) {
  return <div data-slot="card" {...props} className={cx(styles.root, className)} />
}

export interface CardHeaderProps extends ComponentPropsWithRef<'div'> {
  /** Draws a divider below the header, separated from its content by the card's gap. */
  bordered?: boolean
}

/** Title, description, and an optional CardAction placed at the top inline end. */
export function CardHeader({ bordered = false, className, ...props }: CardHeaderProps) {
  return (
    <div
      data-slot="card-header"
      data-bordered={bordered ? '' : undefined}
      {...props}
      className={cx(styles.header, className)}
    />
  )
}

export interface CardTitleProps extends useRender.ComponentProps<'div'> {
  /**
   * Replaces the default <div>, typically with a heading at the page's outline level.
   * @example <CardTitle render={<h3 />}>Shipment SH-1042</CardTitle>
   */
  render?: useRender.ComponentProps<'div'>['render']
}

// Declared outside the literal argument: React's prop types don't list data attributes.
const titleProps = { className: styles.title, 'data-slot': 'card-title' }

/** The card's title. Renders a <div> unless render supplies a heading. */
export function CardTitle({ render, ...props }: CardTitleProps) {
  return useRender({ defaultTagName: 'div', render, props: mergeProps<'div'>(titleProps, props) })
}

export type CardDescriptionProps = ComponentPropsWithRef<'div'>

/** Supporting text below the title. */
export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return (
    <div data-slot="card-description" {...props} className={cx(styles.description, className)} />
  )
}

export type CardActionProps = ComponentPropsWithRef<'div'>

/** A control beside the title and description, such as a button or menu trigger. */
export function CardAction({ className, ...props }: CardActionProps) {
  return <div data-slot="card-action" {...props} className={cx(styles.action, className)} />
}

export type CardContentProps = ComponentPropsWithRef<'div'>

/** The card's main content with the card's inline padding: what it holds, one under the other. */
export function CardContent({ className, ...props }: CardContentProps) {
  return <div data-slot="card-content" {...props} className={cx(styles.content, className)} />
}

export interface CardFooterProps extends ComponentPropsWithRef<'div'> {
  /** Draws a divider above the footer, separated from its content by the card's gap. */
  bordered?: boolean
}

/** A row of actions or summary content at the bottom of the card, which wraps where it must. */
export function CardFooter({ bordered = false, className, ...props }: CardFooterProps) {
  return (
    <div
      data-slot="card-footer"
      data-bordered={bordered ? '' : undefined}
      {...props}
      className={cx(styles.footer, className)}
    />
  )
}
