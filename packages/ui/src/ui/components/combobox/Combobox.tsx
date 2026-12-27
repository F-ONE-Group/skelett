import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import type { ReactNode } from 'react'
import fieldStyles from '../field.module.css'
import itemStyles from '../item.module.css'
import popupStyles from '../popup.module.css'
import { cx, mergeClassName } from '../../utils/classNames'
import { CheckIcon, ChevronDownIcon, XIcon } from '../Icons'
import styles from './Combobox.module.css'
import { usePortalContainer } from '../portal'

export type ComboboxSize = 'sm' | 'md' | 'lg'

export type ComboboxProps<
  Value,
  Multiple extends boolean | undefined = false,
  Item = Value,
> = BaseCombobox.Root.Props<Value, Multiple, Item>

/**
 * A filterable Select: owns the value, the typed query and the open state; renders no element.
 * Pass items and render them through ComboboxList's children function. With multiple, the
 * value is an array and ComboboxChips shows it inside the input group.
 * @example <Combobox items={carriers}>…</Combobox>
 */
export function Combobox<Value, Multiple extends boolean | undefined = false, Item = Value>(
  props: ComboboxProps<Value, Multiple, Item>,
) {
  return <BaseCombobox.Root {...props} />
}

export interface ComboboxInputGroupProps extends BaseCombobox.InputGroup.Props {
  /**
   * Control height, matching Input and SelectTrigger sizes. Chips can make the group taller.
   * @default 'md'
   */
  size?: ComboboxSize
}

/**
 * The shared field box around the input, its chips and its buttons. It shows the focus ring
 * while the input inside has focus, and the invalid border while the input is invalid.
 */
export function ComboboxInputGroup({ size = 'md', className, ...props }: ComboboxInputGroupProps) {
  return (
    <BaseCombobox.InputGroup
      {...props}
      data-slot="combobox-input-group"
      data-size={size}
      className={mergeClassName(cx(fieldStyles.control, styles.inputGroup), className)}
    />
  )
}

export type ComboboxInputProps = BaseCombobox.Input.Props

/**
 * The text input that filters the list; borderless, as ComboboxInputGroup draws the box.
 * Name it with a label element or aria-label.
 */
export function ComboboxInput({ className, ...props }: ComboboxInputProps) {
  return (
    <BaseCombobox.Input
      {...props}
      data-slot="combobox-input"
      className={mergeClassName(styles.input, className)}
    />
  )
}

export type ComboboxTriggerProps = BaseCombobox.Trigger.Props

/** Opens the list from the input group's end, with a chevron. Give it an aria-label. */
export function ComboboxTrigger({ className, children, ...props }: ComboboxTriggerProps) {
  return (
    <BaseCombobox.Trigger
      {...props}
      data-slot="combobox-trigger"
      className={mergeClassName(styles.iconButton, className)}
    >
      {children ?? <ChevronDownIcon />}
    </BaseCombobox.Trigger>
  )
}

export type ComboboxClearProps = BaseCombobox.Clear.Props

/** Clears the value; Base UI renders it only while there is one. Give it an aria-label. */
export function ComboboxClear({ className, children, ...props }: ComboboxClearProps) {
  return (
    <BaseCombobox.Clear
      {...props}
      data-slot="combobox-clear"
      className={mergeClassName(styles.iconButton, className)}
    >
      {children ?? <XIcon />}
    </BaseCombobox.Clear>
  )
}

export type ComboboxChipsProps = BaseCombobox.Chips.Props

/**
 * Lays out the selected values of a multiple combobox, followed by the input. Arrow keys move
 * from the input to the chips; Backspace or Delete removes the focused chip.
 */
export function ComboboxChips({ className, ...props }: ComboboxChipsProps) {
  return (
    <BaseCombobox.Chips
      {...props}
      data-slot="combobox-chips"
      className={mergeClassName(styles.chips, className)}
    />
  )
}

export interface ComboboxChipProps extends BaseCombobox.Chip.Props {
  /** Accessible name of the remove button, such as "Remove ADR". */
  removeLabel: string
}

/** One selected value, with a button that removes it. */
export function ComboboxChip({ removeLabel, className, children, ...props }: ComboboxChipProps) {
  return (
    <BaseCombobox.Chip
      {...props}
      data-slot="combobox-chip"
      className={mergeClassName(styles.chip, className)}
    >
      <span className={styles.chipText}>{children}</span>
      <BaseCombobox.ChipRemove className={styles.chipRemove} aria-label={removeLabel}>
        <XIcon />
      </BaseCombobox.ChipRemove>
    </BaseCombobox.Chip>
  )
}

type ComboboxPositionerProps = BaseCombobox.Positioner.Props

export interface ComboboxContentProps extends BaseCombobox.Popup.Props {
  /** @default 'bottom' */
  side?: ComboboxPositionerProps['side']
  /** @default 4 */
  sideOffset?: ComboboxPositionerProps['sideOffset']
  /** @default 'start' */
  align?: ComboboxPositionerProps['align']
  /** @default 0 */
  alignOffset?: ComboboxPositionerProps['alignOffset']
}

/**
 * The floating panel: Portal, Positioner and Popup, at least as wide as the input group.
 * Place ComboboxEmpty and ComboboxList inside.
 */
export function ComboboxContent({
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignOffset = 0,
  className,
  ...props
}: ComboboxContentProps) {
  return (
    <BaseCombobox.Portal container={usePortalContainer()}>
      <BaseCombobox.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        // The side flips only where the list does not fit on it. A list that would reach past
        // the screen's edge sideways is moved in, and stays on its side: a short list of an
        // input at the edge, as in a Sidebar, would else open above the input.
        collisionAvoidance={{ side: 'flip', align: 'shift' }}
        data-slot="combobox-positioner"
        className={popupStyles.positioner}
      >
        <BaseCombobox.Popup
          {...props}
          data-slot="combobox-content"
          className={mergeClassName(cx(popupStyles.surface, styles.content), className)}
        />
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  )
}

export type ComboboxListProps = BaseCombobox.List.Props

/** The scrolling list. Its children function receives each item of Combobox's items. */
export function ComboboxList({ className, ...props }: ComboboxListProps) {
  return (
    <BaseCombobox.List
      {...props}
      data-slot="combobox-list"
      className={mergeClassName(styles.list, className)}
    />
  )
}

export interface ComboboxItemProps extends BaseCombobox.Item.Props {
  /** A second, muted line under the label, such as a customer's city. */
  description?: ReactNode
}

/** An option: its label, an optional description line, and a check while selected. */
export function ComboboxItem({ description, className, children, ...props }: ComboboxItemProps) {
  return (
    <BaseCombobox.Item
      {...props}
      data-slot="combobox-item"
      className={mergeClassName(cx(itemStyles.item, styles.item), className)}
    >
      <span className={styles.itemText}>
        <span className={styles.itemLabel}>{children}</span>
        {description && <span className={styles.itemDescription}>{description}</span>}
      </span>
      <BaseCombobox.ItemIndicator data-slot="combobox-item-indicator" className={styles.indicator}>
        <CheckIcon />
      </BaseCombobox.ItemIndicator>
    </BaseCombobox.Item>
  )
}

export type ComboboxEmptyProps = BaseCombobox.Empty.Props

/** Shown in place of the list while no item matches the query. */
export function ComboboxEmpty({ className, ...props }: ComboboxEmptyProps) {
  return (
    <BaseCombobox.Empty
      {...props}
      data-slot="combobox-empty"
      className={mergeClassName(styles.empty, className)}
    />
  )
}

export type ComboboxGroupProps = BaseCombobox.Group.Props

/** Groups related items; label it with ComboboxLabel. */
export function ComboboxGroup(props: ComboboxGroupProps) {
  return <BaseCombobox.Group {...props} data-slot="combobox-group" />
}

export type ComboboxLabelProps = BaseCombobox.GroupLabel.Props

/** A heading for a ComboboxGroup, associated with the group automatically. */
export function ComboboxLabel({ className, ...props }: ComboboxLabelProps) {
  return (
    <BaseCombobox.GroupLabel
      {...props}
      data-slot="combobox-label"
      className={mergeClassName(styles.label, className)}
    />
  )
}

export type ComboboxSeparatorProps = BaseCombobox.Separator.Props

/** A divider between items or groups. */
export function ComboboxSeparator({ className, ...props }: ComboboxSeparatorProps) {
  return (
    <BaseCombobox.Separator
      {...props}
      data-slot="combobox-separator"
      className={mergeClassName(itemStyles.separator, className)}
    />
  )
}
