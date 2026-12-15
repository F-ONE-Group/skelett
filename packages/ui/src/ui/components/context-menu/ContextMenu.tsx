import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu'
import type { ComponentPropsWithRef } from 'react'
import { cx, mergeClassName } from '../../utils/classNames'
import popupStyles from '../popup.module.css'
import {
  MenuCheckboxItemPart,
  MenuItemPart,
  MenuLabelPart,
  MenuLinkItemPart,
  MenuRadioItemPart,
  MenuSeparatorPart,
  MenuShortcutPart,
  MenuSubTriggerPart,
} from '../dropdown-menu/MenuParts'
import type { MenuInsetProps, MenuItemAppearance } from '../dropdown-menu/MenuParts'
import menuStyles from '../dropdown-menu/DropdownMenu.module.css'
import styles from './ContextMenu.module.css'
import { usePortalContainer } from '../portal'

/*
 * ContextMenu shares its rows and popup styles with DropdownMenu: Base UI's ContextMenu
 * re-exports Menu's item parts, and only the root, trigger, and positioning differ.
 */

type PositionerProps = BaseContextMenu.Positioner.Props

export type ContextMenuProps = BaseContextMenu.Root.Props

/** Groups the parts of a menu that opens on right click or long press. Renders no element. */
export function ContextMenu(props: ContextMenuProps) {
  return <BaseContextMenu.Root {...props} />
}

export type ContextMenuTriggerProps = BaseContextMenu.Trigger.Props

/**
 * The area that opens the menu on right click or long press. Renders a `<div>` that keeps
 * the consumer's layout; Skelett only disables text selection and adds a focus ring.
 */
export function ContextMenuTrigger({ className, ...props }: ContextMenuTriggerProps) {
  return (
    <BaseContextMenu.Trigger
      {...props}
      data-slot="context-menu-trigger"
      className={mergeClassName(styles.trigger, className)}
    />
  )
}

export type ContextMenuPortalProps = BaseContextMenu.Portal.Props

/** Moves its children to the end of the document body. ContextMenuContent includes one. */
export function ContextMenuPortal(props: ContextMenuPortalProps) {
  return (
    <BaseContextMenu.Portal
      container={usePortalContainer()}
      {...props}
      data-slot="context-menu-portal"
    />
  )
}

export interface ContextMenuContentProps extends BaseContextMenu.Popup.Props {
  /** Side of the pointer to open on; flips to avoid collisions. @default 'inline-end' */
  side?: PositionerProps['side']
  /** @default 0 */
  sideOffset?: PositionerProps['sideOffset']
  /** @default 'start' */
  align?: PositionerProps['align']
  /** @default 4 */
  alignOffset?: PositionerProps['alignOffset']
}

/** The menu popup in a portal, positioned at the pointer. Other props go to the popup. */
export function ContextMenuContent({
  side = 'inline-end',
  sideOffset = 0,
  align = 'start',
  alignOffset = 4,
  className,
  ...props
}: ContextMenuContentProps) {
  return (
    <BaseContextMenu.Portal container={usePortalContainer()}>
      <BaseContextMenu.Positioner
        className={popupStyles.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <BaseContextMenu.Popup
          {...props}
          data-slot="context-menu-content"
          className={mergeClassName(cx(popupStyles.surface, menuStyles.content), className)}
        />
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  )
}

export type ContextMenuGroupProps = BaseContextMenu.Group.Props

/** Groups related items; label it with ContextMenuLabel. */
export function ContextMenuGroup(props: ContextMenuGroupProps) {
  return <BaseContextMenu.Group {...props} data-slot="context-menu-group" />
}

export type ContextMenuLabelProps = BaseContextMenu.GroupLabel.Props & MenuInsetProps

/** Visible heading and accessible name of its group. Place it inside a group or radio group. */
export function ContextMenuLabel(props: ContextMenuLabelProps) {
  return <MenuLabelPart {...props} scope="context-menu" />
}

export type ContextMenuItemProps = BaseContextMenu.Item.Props & MenuItemAppearance

/** An action row. Closes the menu on click unless closeOnClick is false. */
export function ContextMenuItem(props: ContextMenuItemProps) {
  return <MenuItemPart {...props} scope="context-menu" />
}

export type ContextMenuLinkItemProps = BaseContextMenu.LinkItem.Props & MenuItemAppearance

/** A row that renders a native link for navigation. */
export function ContextMenuLinkItem(props: ContextMenuLinkItemProps) {
  return <MenuLinkItemPart {...props} scope="context-menu" />
}

export type ContextMenuCheckboxItemProps = BaseContextMenu.CheckboxItem.Props

/** A row that toggles a setting, with a check at the inline start. Keeps the menu open. */
export function ContextMenuCheckboxItem(props: ContextMenuCheckboxItemProps) {
  return <MenuCheckboxItemPart {...props} scope="context-menu" />
}

export type ContextMenuRadioGroupProps = BaseContextMenu.RadioGroup.Props

/** Holds the value of its radio items. */
export function ContextMenuRadioGroup(props: ContextMenuRadioGroupProps) {
  return <BaseContextMenu.RadioGroup {...props} data-slot="context-menu-radio-group" />
}

export type ContextMenuRadioItemProps = BaseContextMenu.RadioItem.Props

/** One choice in a radio group, with a dot at the inline start. Keeps the menu open. */
export function ContextMenuRadioItem(props: ContextMenuRadioItemProps) {
  return <MenuRadioItemPart {...props} scope="context-menu" />
}

export type ContextMenuSeparatorProps = BaseContextMenu.Separator.Props

/** A rule between groups of items. */
export function ContextMenuSeparator(props: ContextMenuSeparatorProps) {
  return <MenuSeparatorPart {...props} scope="context-menu" />
}

export type ContextMenuShortcutProps = ComponentPropsWithRef<'span'>

/** Keyboard hint at the inline end of an item. Display only: it binds no keys. */
export function ContextMenuShortcut(props: ContextMenuShortcutProps) {
  return <MenuShortcutPart {...props} scope="context-menu" />
}

export type ContextMenuSubProps = BaseContextMenu.SubmenuRoot.Props

/** Groups the parts of a submenu. Renders no element. */
export function ContextMenuSub(props: ContextMenuSubProps) {
  return <BaseContextMenu.SubmenuRoot {...props} />
}

export type ContextMenuSubTriggerProps = BaseContextMenu.SubmenuTrigger.Props & MenuInsetProps

/** The row that opens a submenu, with a chevron at the inline end. Opens on hover by default. */
export function ContextMenuSubTrigger(props: ContextMenuSubTriggerProps) {
  return <MenuSubTriggerPart {...props} scope="context-menu" />
}

export interface ContextMenuSubContentProps extends ContextMenuContentProps {
  /** @default 'inline-end' */
  side?: PositionerProps['side']
  /** @default 0 */
  sideOffset?: PositionerProps['sideOffset']
  /** @default 'start' */
  align?: PositionerProps['align']
  /** Moves the popup up by its border and padding, so its first item lines up with the trigger. @default -5 */
  alignOffset?: PositionerProps['alignOffset']
}

/** The submenu popup in a portal, positioned beside its trigger. Other props go to the popup. */
export function ContextMenuSubContent({
  side = 'inline-end',
  sideOffset = 0,
  align = 'start',
  alignOffset = -5,
  className,
  ...props
}: ContextMenuSubContentProps) {
  return (
    <BaseContextMenu.Portal>
      <BaseContextMenu.Positioner
        className={popupStyles.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <BaseContextMenu.Popup
          {...props}
          data-slot="context-menu-sub-content"
          className={mergeClassName(
            cx(popupStyles.surface, menuStyles.content, menuStyles.subContent),
            className,
          )}
        />
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  )
}
