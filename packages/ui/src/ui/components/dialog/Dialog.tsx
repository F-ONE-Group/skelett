import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { use } from 'react'
import type { ComponentPropsWithRef } from 'react'
import { Button } from '../button'
import { cx, mergeClassName } from '../../utils/classNames'
import { XIcon } from '../Icons'
import { ComponentMessagesContext } from '../messages'
import styles from './Dialog.module.css'
import { usePortalContainer } from '../portal'

export type DialogProps<Payload = unknown> = BaseDialog.Root.Props<Payload>

/** Groups the dialog parts and owns the open state. Renders no element. */
export function Dialog<Payload>(props: DialogProps<Payload>) {
  return <BaseDialog.Root {...props} />
}

export type DialogTriggerProps<Payload = unknown> = BaseDialog.Trigger.Props<Payload>

/** Opens the dialog. Unstyled; compose a Button with render={<Button />}. */
export function DialogTrigger<Payload>(props: DialogTriggerProps<Payload>) {
  return <BaseDialog.Trigger data-slot="dialog-trigger" {...props} />
}

export type DialogPortalProps = BaseDialog.Portal.Props

/** Moves the overlay and popup to the end of <body>. DialogContent includes it. */
export function DialogPortal(props: DialogPortalProps) {
  return <BaseDialog.Portal data-slot="dialog-portal" container={usePortalContainer()} {...props} />
}

export type DialogCloseProps = BaseDialog.Close.Props

/** Closes the dialog. Unstyled; compose a Button with render={<Button />}. */
export function DialogClose(props: DialogCloseProps) {
  return <BaseDialog.Close data-slot="dialog-close" {...props} />
}

export type DialogOverlayProps = BaseDialog.Backdrop.Props

/** Dims the page behind the dialog. DialogContent includes it; nested dialogs render none. */
export function DialogOverlay({ className, ...props }: DialogOverlayProps) {
  return (
    <BaseDialog.Backdrop
      data-slot="dialog-overlay"
      {...props}
      className={mergeClassName(styles.overlay, className)}
    />
  )
}

export interface DialogContentProps extends BaseDialog.Popup.Props {
  /** 'lg' is wider, for a dialog holding a form's panels. @default 'default' */
  size?: 'default' | 'lg'
  /**
   * Renders an icon-only close button at the top inline end, named by the messages' dialog.close.
   * Modal dialogs need a close control inside the popup for touch screen readers.
   * @default true
   */
  showCloseButton?: boolean
}

/**
 * The dialog surface: portal, overlay, and a centered popup that scrolls when it outgrows the viewport.
 * Props go to Base UI's Popup. Set --dialog-width through className for a width no size gives.
 */
export function DialogContent({
  className,
  children,
  size = 'default',
  showCloseButton = true,
  ...props
}: DialogContentProps) {
  const messages = use(ComponentMessagesContext).dialog
  return (
    <DialogPortal>
      <DialogOverlay />
      <BaseDialog.Viewport data-slot="dialog-viewport" className={styles.viewport}>
        <BaseDialog.Popup
          data-slot="dialog-content"
          data-size={size}
          {...props}
          className={mergeClassName(styles.content, className)}
        >
          {children}
          {showCloseButton && (
            <BaseDialog.Close
              data-slot="dialog-close"
              aria-label={messages.close}
              className={styles.close}
              render={<Button variant="ghost" intent="neutral" size="sm" iconOnly />}
            >
              <XIcon data-icon="only" />
            </BaseDialog.Close>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </DialogPortal>
  )
}

export type DialogHeaderProps = ComponentPropsWithRef<'div'>

/** Stacks the title and description: centered on small screens, start-aligned from --viewport-sm. */
export function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return <div data-slot="dialog-header" {...props} className={cx(styles.header, className)} />
}

export interface DialogFooterProps extends ComponentPropsWithRef<'div'> {
  /** Appends an outline close button, saying the messages' dialog.close. @default false */
  showCloseButton?: boolean
}

/** Action row: stacked with the first action at the bottom on small screens, end-aligned from --viewport-sm. */
export function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: DialogFooterProps) {
  const messages = use(ComponentMessagesContext).dialog
  return (
    <div data-slot="dialog-footer" {...props} className={cx(styles.footer, className)}>
      {children}
      {showCloseButton && (
        <BaseDialog.Close render={<Button variant="outline" intent="neutral" />}>
          {messages.close}
        </BaseDialog.Close>
      )}
    </div>
  )
}

export type DialogTitleProps = BaseDialog.Title.Props

/** Labels the dialog through aria-labelledby. Renders an <h2>; every dialog needs one. */
export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return (
    <BaseDialog.Title
      data-slot="dialog-title"
      {...props}
      className={mergeClassName(styles.title, className)}
    />
  )
}

export type DialogDescriptionProps = BaseDialog.Description.Props

/** Describes the dialog through aria-describedby. Renders a <p>. */
export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <BaseDialog.Description
      data-slot="dialog-description"
      {...props}
      className={mergeClassName(styles.description, className)}
    />
  )
}
