import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { createContext, use } from 'react'
import type { ComponentPropsWithRef } from 'react'
import { Button } from '../button'
import { mergeClassName, cx } from '../../utils/classNames'
import { XIcon } from '../Icons'
import { ComponentMessagesContext } from '../messages'
import styles from './Sheet.module.css'
import { usePortalContainer } from '../portal'

// Whether the open sheet dims and blocks the page behind it.
const ModalContext = createContext(true)

export type SheetProps<Payload = unknown> = BaseDialog.Root.Props<Payload>

/**
 * Groups the sheet parts and owns the open state. Renders no element. A sheet is modal by
 * default; with modal={false} the page beside it stays usable, and disablePointerDismissal
 * keeps it open while the user works there.
 */
export function Sheet<Payload>({ modal = true, ...props }: SheetProps<Payload>) {
  return (
    <ModalContext value={modal !== false}>
      <BaseDialog.Root modal={modal} {...props} />
    </ModalContext>
  )
}

export type SheetTriggerProps<Payload = unknown> = BaseDialog.Trigger.Props<Payload>

/** Opens the sheet. Unstyled; compose a Button with render={<Button />}. */
export function SheetTrigger<Payload>(props: SheetTriggerProps<Payload>) {
  return <BaseDialog.Trigger data-slot="sheet-trigger" {...props} />
}

export type SheetCloseProps = BaseDialog.Close.Props

/** Closes the sheet. Unstyled; compose a Button with render={<Button />}. */
export function SheetClose(props: SheetCloseProps) {
  return <BaseDialog.Close data-slot="sheet-close" {...props} />
}

export interface SheetContentProps extends BaseDialog.Popup.Props {
  /**
   * Renders an icon-only close button at the top inline end, named by the messages' sheet.close.
   * Modal sheets need a close control inside for touch screen readers.
   * @default true
   */
  showCloseButton?: boolean
  /**
   * Where it comes from. end: the inline end, at every width. auto: the bottom on a phone,
   * as tall as its content up to most of the screen, for something settled with a thumb, and
   * the inline end from 40rem.
   * @default 'end'
   */
  side?: 'end' | 'auto'
  /**
   * How much of a wide screen it takes. half: half of it, for content that grows with the
   * screen. narrow: as wide as a form, for a short task, which leaves the page it is about in
   * view.
   * @default 'half'
   */
  width?: 'half' | 'narrow'
}

/**
 * The sheet surface: a full-height panel that slides in from the inline end. It takes the
 * whole width on small screens and half the viewport on large ones, so content such as a
 * map grows with the screen; width="narrow" keeps it as wide as a form. Set --sheet-width
 * through className for another width.
 * Children are laid out as a column: a SheetHeader, a SheetBody that scrolls, then an
 * optional SheetFooter. With side="auto" it rises from the bottom on a phone.
 */
export function SheetContent({
  className,
  children,
  showCloseButton = true,
  side = 'end',
  width = 'half',
  ...props
}: SheetContentProps) {
  const messages = use(ComponentMessagesContext).sheet
  const modal = use(ModalContext)
  return (
    <BaseDialog.Portal data-slot="sheet-portal" container={usePortalContainer()}>
      {modal && <BaseDialog.Backdrop data-slot="sheet-overlay" className={styles.overlay} />}
      <BaseDialog.Popup
        data-slot="sheet-content"
        data-side={side}
        data-width={width}
        {...props}
        className={mergeClassName(styles.content, className)}
      >
        {children}
        {showCloseButton && (
          <BaseDialog.Close
            data-slot="sheet-close"
            aria-label={messages.close}
            className={styles.close}
            render={<Button variant="ghost" intent="neutral" size="sm" iconOnly />}
          >
            <XIcon data-icon="only" />
          </BaseDialog.Close>
        )}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  )
}

export type SheetHeaderProps = ComponentPropsWithRef<'div'>

/** The title, its description and anything that names what the sheet shows, above the body. */
export function SheetHeader({ className, ...props }: SheetHeaderProps) {
  return <div data-slot="sheet-header" {...props} className={cx(styles.header, className)} />
}

export type SheetBodyProps = ComponentPropsWithRef<'div'>

/**
 * Fills the rest of the sheet and scrolls when its content is taller. What it holds stands one under
 * the other, apart: wrap what belongs on one line, such as a few buttons, in an element of its own.
 */
export function SheetBody({ className, ...props }: SheetBodyProps) {
  return <div data-slot="sheet-body" {...props} className={cx(styles.body, className)} />
}

export type SheetFooterProps = ComponentPropsWithRef<'div'>

/** What ends the sheet, such as Done, under the body and in sight while it scrolls. */
export function SheetFooter({ className, ...props }: SheetFooterProps) {
  return <div data-slot="sheet-footer" {...props} className={cx(styles.footer, className)} />
}

export type SheetTitleProps = BaseDialog.Title.Props

/** Labels the sheet through aria-labelledby. Renders an <h2>; every sheet needs one. */
export function SheetTitle({ className, ...props }: SheetTitleProps) {
  return (
    <BaseDialog.Title
      data-slot="sheet-title"
      {...props}
      className={mergeClassName(styles.title, className)}
    />
  )
}

export type SheetDescriptionProps = BaseDialog.Description.Props

/** Describes the sheet through aria-describedby. Renders a <p>. */
export function SheetDescription({ className, ...props }: SheetDescriptionProps) {
  return (
    <BaseDialog.Description
      data-slot="sheet-description"
      {...props}
      className={mergeClassName(styles.description, className)}
    />
  )
}
