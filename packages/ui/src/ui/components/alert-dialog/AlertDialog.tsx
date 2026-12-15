import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog'
import type { ComponentPropsWithRef } from 'react'
import { Button } from '../button'
import type { ButtonIntent, ButtonSize, ButtonVariant } from '../button'
import { cx, mergeClassName } from '../../utils/classNames'
import type { Intent } from '../intent'
import dialogStyles from '../dialog/Dialog.module.css'
import styles from './AlertDialog.module.css'
import { usePortalContainer } from '../portal'

export type AlertDialogProps<Payload = unknown> = BaseAlertDialog.Root.Props<Payload>

/**
 * Groups the alert dialog parts and owns the open state. Renders no element.
 * Always modal; outside presses do not close it, Escape does.
 */
export function AlertDialog<Payload>(props: AlertDialogProps<Payload>) {
  return <BaseAlertDialog.Root {...props} />
}

export type AlertDialogTriggerProps<Payload = unknown> = BaseAlertDialog.Trigger.Props<Payload>

/** Opens the alert dialog. Unstyled; compose a Button with render={<Button />}. */
export function AlertDialogTrigger<Payload>(props: AlertDialogTriggerProps<Payload>) {
  return <BaseAlertDialog.Trigger data-slot="alert-dialog-trigger" {...props} />
}

export type AlertDialogPortalProps = BaseAlertDialog.Portal.Props

/** Moves the overlay and popup to the end of <body>. AlertDialogContent includes it. */
export function AlertDialogPortal(props: AlertDialogPortalProps) {
  return (
    <BaseAlertDialog.Portal
      data-slot="alert-dialog-portal"
      container={usePortalContainer()}
      {...props}
    />
  )
}

export type AlertDialogOverlayProps = BaseAlertDialog.Backdrop.Props

/** Dims the page behind the alert dialog. AlertDialogContent includes it. */
export function AlertDialogOverlay({ className, ...props }: AlertDialogOverlayProps) {
  return (
    <BaseAlertDialog.Backdrop
      data-slot="alert-dialog-overlay"
      {...props}
      className={mergeClassName(dialogStyles.overlay, className)}
    />
  )
}

export type AlertDialogSize = 'default' | 'sm'

export interface AlertDialogContentProps extends BaseAlertDialog.Popup.Props {
  /** 'sm' is narrower, keeps the header centered, and splits the footer into two equal columns. */
  size?: AlertDialogSize
}

/**
 * The alert dialog surface: portal, overlay, and a centered popup without a close button.
 * Props go to Base UI's Popup. Set --alert-dialog-width through className to change the width.
 */
export function AlertDialogContent({
  className,
  size = 'default',
  ...props
}: AlertDialogContentProps) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <BaseAlertDialog.Viewport data-slot="alert-dialog-viewport" className={dialogStyles.viewport}>
        <BaseAlertDialog.Popup
          data-slot="alert-dialog-content"
          data-size={size}
          {...props}
          className={mergeClassName(cx(dialogStyles.content, styles.content), className)}
        />
      </BaseAlertDialog.Viewport>
    </AlertDialogPortal>
  )
}

export type AlertDialogHeaderProps = ComponentPropsWithRef<'div'>

/** Stacks media, title, and description; the default size aligns them to the start from --viewport-sm. */
export function AlertDialogHeader({ className, ...props }: AlertDialogHeaderProps) {
  return <div data-slot="alert-dialog-header" {...props} className={cx(styles.header, className)} />
}

export type AlertDialogFooterProps = ComponentPropsWithRef<'div'>

/** Action row: place AlertDialogCancel before AlertDialogAction. */
export function AlertDialogFooter({ className, ...props }: AlertDialogFooterProps) {
  return (
    <div
      data-slot="alert-dialog-footer"
      {...props}
      className={cx(dialogStyles.footer, styles.footer, className)}
    />
  )
}

export interface AlertDialogMediaProps extends ComponentPropsWithRef<'div'> {
  /** Color family of the tile. @default 'neutral' */
  intent?: Intent
}

/** A square tile for an icon above the title, or beside it from --viewport-sm. Mark the icon with data-icon. */
export function AlertDialogMedia({
  intent = 'neutral',
  className,
  ...props
}: AlertDialogMediaProps) {
  return (
    <div
      data-slot="alert-dialog-media"
      data-intent={intent}
      {...props}
      className={cx(styles.media, className)}
    />
  )
}

export type AlertDialogTitleProps = BaseAlertDialog.Title.Props

/** Labels the alert dialog through aria-labelledby. Renders an <h2>; every alert dialog needs one. */
export function AlertDialogTitle({ className, ...props }: AlertDialogTitleProps) {
  return (
    <BaseAlertDialog.Title
      data-slot="alert-dialog-title"
      {...props}
      className={mergeClassName(cx(dialogStyles.title, styles.title), className)}
    />
  )
}

export type AlertDialogDescriptionProps = BaseAlertDialog.Description.Props

/** Describes the consequence through aria-describedby. Renders a <p>. */
export function AlertDialogDescription({ className, ...props }: AlertDialogDescriptionProps) {
  return (
    <BaseAlertDialog.Description
      data-slot="alert-dialog-description"
      {...props}
      className={mergeClassName(dialogStyles.description, className)}
    />
  )
}

/** Close props plus the Skelett Button appearance it renders. */
interface AlertDialogButtonProps extends BaseAlertDialog.Close.Props {
  variant?: ButtonVariant
  intent?: ButtonIntent
  size?: ButtonSize
  /** Pending state: blocks activation and closing, keeps focus, and sets aria-busy. */
  loading?: boolean
}

export type AlertDialogActionProps = AlertDialogButtonProps

/**
 * The confirming action: a Skelett Button (solid accent by default) that closes the alert dialog.
 * To keep it open while work runs, call event.preventBaseUIHandler() in onClick, set loading,
 * and close through controlled open state when done.
 */
export function AlertDialogAction({
  variant,
  intent,
  size,
  loading,
  ...props
}: AlertDialogActionProps) {
  return (
    <BaseAlertDialog.Close
      data-slot="alert-dialog-action"
      render={<Button variant={variant} intent={intent} size={size} loading={loading} />}
      {...props}
    />
  )
}

export type AlertDialogCancelProps = AlertDialogButtonProps

/** Dismisses the alert dialog: an outline, neutral Skelett Button by default. */
export function AlertDialogCancel({
  variant = 'outline',
  intent = 'neutral',
  size,
  loading,
  ...props
}: AlertDialogCancelProps) {
  return (
    <BaseAlertDialog.Close
      data-slot="alert-dialog-cancel"
      render={<Button variant={variant} intent={intent} size={size} loading={loading} />}
      {...props}
    />
  )
}
