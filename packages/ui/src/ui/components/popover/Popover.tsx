import { Popover as BasePopover } from '@base-ui/react/popover'
import type { ComponentPropsWithRef } from 'react'
import { cx, mergeClassName } from '../../utils/classNames'
import popup from '../popup.module.css'
import styles from './Popover.module.css'
import { usePortalContainer } from '../portal'

export type PopoverProps<Payload = unknown> = BasePopover.Root.Props<Payload>

/** Groups a trigger with its content. Controlled through open/onOpenChange or uncontrolled. */
export function Popover<Payload>(props: PopoverProps<Payload>) {
  return <BasePopover.Root {...props} />
}

export type PopoverTriggerProps<Payload = unknown> = BasePopover.Trigger.Props<Payload>

/**
 * The button that toggles the popover; unstyled by default.
 * Compose a control with render, e.g. render={<Button variant="outline" />}.
 */
export function PopoverTrigger<Payload>(props: PopoverTriggerProps<Payload>) {
  return <BasePopover.Trigger data-slot="popover-trigger" {...props} />
}

type PopoverPositionerProps = BasePopover.Positioner.Props

export interface PopoverContentProps extends BasePopover.Popup.Props {
  /**
   * Side of the trigger to place the popover on; flips to avoid collisions.
   * @default 'bottom'
   */
  side?: PopoverPositionerProps['side']
  /**
   * Distance from the trigger in pixels.
   * @default 4
   */
  sideOffset?: PopoverPositionerProps['sideOffset']
  /**
   * Alignment against the chosen side.
   * @default 'center'
   */
  align?: PopoverPositionerProps['align']
  /**
   * Offset along the alignment axis in pixels.
   * @default 0
   */
  alignOffset?: PopoverPositionerProps['alignOffset']
  /** What to place the popover against, such as a field around its trigger. @default the trigger */
  anchor?: PopoverPositionerProps['anchor']
}

/**
 * The portalled, positioned popover panel, 18rem wide. Other props go to the Base UI Popup,
 * including initialFocus and finalFocus. Content taller than the viewport scrolls.
 */
export function PopoverContent({
  side = 'bottom',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  anchor,
  className,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal container={usePortalContainer()}>
      <BasePopover.Positioner
        className={popup.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
      >
        <BasePopover.Popup
          data-slot="popover-content"
          {...props}
          className={mergeClassName(cx(popup.surface, styles.content), className)}
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  )
}

export type PopoverHeaderProps = ComponentPropsWithRef<'div'>

/** Stacks a PopoverTitle and PopoverDescription. */
export function PopoverHeader({ className, ...props }: PopoverHeaderProps) {
  return <div data-slot="popover-header" {...props} className={cx(styles.header, className)} />
}

export type PopoverTitleProps = BasePopover.Title.Props

/** Heading that labels the popover; renders an <h2>. Change the level with render={<h3 />}. */
export function PopoverTitle({ className, ...props }: PopoverTitleProps) {
  return (
    <BasePopover.Title
      data-slot="popover-title"
      {...props}
      className={mergeClassName(styles.title, className)}
    />
  )
}

export type PopoverDescriptionProps = BasePopover.Description.Props

/** Muted supporting text announced as the popover's description; renders a <p>. */
export function PopoverDescription({ className, ...props }: PopoverDescriptionProps) {
  return (
    <BasePopover.Description
      data-slot="popover-description"
      {...props}
      className={mergeClassName(styles.description, className)}
    />
  )
}

export type PopoverCloseProps = BasePopover.Close.Props

/**
 * A button that closes the popover; unstyled by default.
 * Compose a control with render, e.g. render={<Button variant="outline" />}.
 */
export function PopoverClose(props: PopoverCloseProps) {
  return <BasePopover.Close data-slot="popover-close" {...props} />
}
