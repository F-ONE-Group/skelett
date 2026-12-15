import { Select as BaseSelect } from '@base-ui/react/select'
import fieldStyles from '../field.module.css'
import itemStyles from '../item.module.css'
import popupStyles from '../popup.module.css'
import { cx, mergeClassName } from '../../utils/classNames'
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from '../Icons'
import styles from './Select.module.css'
import { usePortalContainer } from '../portal'

export type SelectSize = 'sm' | 'md' | 'lg'

export type SelectProps<
  Value,
  Multiple extends boolean | undefined = false,
> = BaseSelect.Root.Props<Value, Multiple>

/**
 * Owns the value and open state; renders no element.
 * Pass items so SelectValue shows the selected item's label instead of its raw value.
 * @example <Select items={carriers}>…</Select>
 */
export function Select<Value, Multiple extends boolean | undefined = false>(
  props: SelectProps<Value, Multiple>,
) {
  return <BaseSelect.Root {...props} />
}

export type SelectGroupProps = BaseSelect.Group.Props

/** Groups related items; label it with SelectLabel. */
export function SelectGroup(props: SelectGroupProps) {
  return <BaseSelect.Group {...props} data-slot="select-group" />
}

export type SelectValueProps = BaseSelect.Value.Props

/**
 * The selected item's label, or the placeholder while nothing is selected.
 * Labels come from Select's items prop; a children function formats the value instead.
 */
export function SelectValue({ className, ...props }: SelectValueProps) {
  return (
    <BaseSelect.Value
      {...props}
      data-slot="select-value"
      className={mergeClassName(styles.value, className)}
    />
  )
}

export interface SelectTriggerProps extends BaseSelect.Trigger.Props {
  /**
   * Control height, matching Button and Input sizes.
   * @default 'md'
   */
  size?: SelectSize
}

/**
 * The button that opens the list, with the shared field box and a chevron.
 * Place SelectValue inside. Name it with Field.Label or aria-label.
 */
export function SelectTrigger({ size = 'md', className, children, ...props }: SelectTriggerProps) {
  return (
    <BaseSelect.Trigger
      {...props}
      data-slot="select-trigger"
      data-size={size}
      className={mergeClassName(cx(fieldStyles.control, styles.trigger), className)}
    >
      {children}
      <BaseSelect.Icon data-slot="select-icon" className={styles.icon}>
        <ChevronDownIcon />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  )
}

type SelectPositionerProps = BaseSelect.Positioner.Props

export interface SelectContentProps extends BaseSelect.Popup.Props {
  /**
   * Overlaps the trigger so the selected item's text lines up with the value.
   * Base UI skips it for touch input and when space is short, and then uses
   * side and align. Set false to open the list below the trigger like a menu.
   * @default true
   */
  alignItemWithTrigger?: SelectPositionerProps['alignItemWithTrigger']
  /** @default 'bottom' */
  side?: SelectPositionerProps['side']
  /** @default 4 */
  sideOffset?: SelectPositionerProps['sideOffset']
  /** @default 'center' */
  align?: SelectPositionerProps['align']
  /** @default 0 */
  alignOffset?: SelectPositionerProps['alignOffset']
}

/**
 * The floating list: Portal, Positioner, and Popup around a scrollable List.
 * Scroll buttons appear while the list overflows. Other props go to the Popup.
 */
export function SelectContent({
  alignItemWithTrigger = true,
  side = 'bottom',
  sideOffset = 4,
  align = 'center',
  alignOffset = 0,
  className,
  children,
  ...props
}: SelectContentProps) {
  return (
    <BaseSelect.Portal container={usePortalContainer()}>
      <BaseSelect.Positioner
        alignItemWithTrigger={alignItemWithTrigger}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        data-slot="select-positioner"
        className={popupStyles.positioner}
      >
        <BaseSelect.Popup
          {...props}
          data-slot="select-content"
          className={mergeClassName(cx(popupStyles.surface, styles.content), className)}
        >
          <SelectScrollUpButton />
          <BaseSelect.List data-slot="select-list" className={styles.list}>
            {children}
          </BaseSelect.List>
          <SelectScrollDownButton />
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  )
}

export type SelectLabelProps = BaseSelect.GroupLabel.Props

/** A heading for a SelectGroup, associated with the group automatically. */
export function SelectLabel({ className, ...props }: SelectLabelProps) {
  return (
    <BaseSelect.GroupLabel
      {...props}
      data-slot="select-label"
      className={mergeClassName(styles.label, className)}
    />
  )
}

export type SelectItemProps = BaseSelect.Item.Props

/**
 * An option. Children become its text; the check shows at the inline end while selected.
 * Set label when the children are not plain text, for keyboard type-ahead.
 */
export function SelectItem({ className, children, ...props }: SelectItemProps) {
  return (
    <BaseSelect.Item
      {...props}
      data-slot="select-item"
      className={mergeClassName(cx(itemStyles.item, styles.item), className)}
    >
      <BaseSelect.ItemText data-slot="select-item-text" className={styles.itemText}>
        {children}
      </BaseSelect.ItemText>
      <BaseSelect.ItemIndicator data-slot="select-item-indicator" className={styles.indicator}>
        <CheckIcon />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  )
}

export type SelectSeparatorProps = BaseSelect.Separator.Props

/** A divider between items or groups. */
export function SelectSeparator({ className, ...props }: SelectSeparatorProps) {
  return (
    <BaseSelect.Separator
      {...props}
      data-slot="select-separator"
      className={mergeClassName(cx(itemStyles.separator, styles.separator), className)}
    />
  )
}

export type SelectScrollUpButtonProps = BaseSelect.ScrollUpArrow.Props

/** Scrolls the list up while hovered. SelectContent renders it; it is hidden for touch input. */
export function SelectScrollUpButton({ className, children, ...props }: SelectScrollUpButtonProps) {
  return (
    <BaseSelect.ScrollUpArrow
      {...props}
      data-slot="select-scroll-up-button"
      className={mergeClassName(styles.scrollButton, className)}
    >
      {children ?? <ChevronUpIcon />}
    </BaseSelect.ScrollUpArrow>
  )
}

export type SelectScrollDownButtonProps = BaseSelect.ScrollDownArrow.Props

/** Scrolls the list down while hovered. SelectContent renders it; it is hidden for touch input. */
export function SelectScrollDownButton({
  className,
  children,
  ...props
}: SelectScrollDownButtonProps) {
  return (
    <BaseSelect.ScrollDownArrow
      {...props}
      data-slot="select-scroll-down-button"
      className={mergeClassName(styles.scrollButton, className)}
    >
      {children ?? <ChevronDownIcon />}
    </BaseSelect.ScrollDownArrow>
  )
}
