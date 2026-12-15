import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import { mergeClassName } from '../../utils/classNames'
import styles from './Tooltip.module.css'
import { usePortalContainer } from '../portal'

export type TooltipProviderProps = BaseTooltip.Provider.Props

/**
 * Shares hover delays between the tooltips inside it: once one tooltip is visible, neighbours
 * open instantly. Render one near the application root; tooltips also work without it.
 * `delay` (default 600 ms) and `closeDelay` (default 0 ms) apply to every trigger inside that
 * does not set its own; `timeout` (default 400 ms) is how long the group stays instant.
 */
export function TooltipProvider(props: TooltipProviderProps) {
  return <BaseTooltip.Provider {...props} />
}

export type TooltipProps<Payload = unknown> = BaseTooltip.Root.Props<Payload>

/** Groups a trigger with its content. Controlled through open/onOpenChange or uncontrolled. */
export function Tooltip<Payload>(props: TooltipProps<Payload>) {
  return <BaseTooltip.Root {...props} />
}

export type TooltipTriggerProps<Payload = unknown> = BaseTooltip.Trigger.Props<Payload>

/**
 * The element that opens the tooltip on hover and keyboard focus; unstyled by default.
 * Compose a control with render, e.g. render={<Button />}, and give it an accessible name:
 * the tooltip is a visual hint and does not label its trigger.
 */
export function TooltipTrigger<Payload>(props: TooltipTriggerProps<Payload>) {
  return <BaseTooltip.Trigger data-slot="tooltip-trigger" {...props} />
}

type TooltipPositionerProps = BaseTooltip.Positioner.Props

export interface TooltipContentProps extends BaseTooltip.Popup.Props {
  /**
   * Side of the trigger to place the tooltip on; flips to avoid collisions.
   * @default 'top'
   */
  side?: TooltipPositionerProps['side']
  /**
   * Distance from the trigger in pixels.
   * @default 4
   */
  sideOffset?: TooltipPositionerProps['sideOffset']
  /**
   * Alignment against the chosen side.
   * @default 'center'
   */
  align?: TooltipPositionerProps['align']
  /**
   * Offset along the alignment axis in pixels.
   * @default 0
   */
  alignOffset?: TooltipPositionerProps['alignOffset']
}

/**
 * The portalled, positioned tooltip with an arrow. Other props go to the Base UI Popup.
 * Keep content short and non-interactive; use a Popover for anything users must act on.
 */
export function TooltipContent({
  side = 'top',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  className,
  children,
  ...props
}: TooltipContentProps) {
  return (
    <BaseTooltip.Portal container={usePortalContainer()}>
      <BaseTooltip.Positioner
        className={styles.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <BaseTooltip.Popup
          data-slot="tooltip-content"
          {...props}
          className={mergeClassName(styles.popup, className)}
        >
          {children}
          <BaseTooltip.Arrow data-slot="tooltip-arrow" className={styles.arrow} />
        </BaseTooltip.Popup>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  )
}
