import { Menu } from '@base-ui/react/menu'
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
} from './MenuParts'
import type { MenuInsetProps, MenuItemAppearance } from './MenuParts'
import styles from './DropdownMenu.module.css'
import { usePortalContainer } from '../portal'

type PositionerProps = Menu.Positioner.Props

export type DropdownMenuProps<Payload = unknown> = Menu.Root.Props<Payload>

/** Groups the parts of a menu that opens from a trigger. Renders no element. */
export function DropdownMenu<Payload>(props: DropdownMenuProps<Payload>) {
  return <Menu.Root {...props} />
}

export type DropdownMenuPortalProps = Menu.Portal.Props

/** Moves its children to the end of the document body. DropdownMenuContent includes one. */
export function DropdownMenuPortal(props: DropdownMenuPortalProps) {
  return (
    <Menu.Portal container={usePortalContainer()} {...props} data-slot="dropdown-menu-portal" />
  )
}

export type DropdownMenuTriggerProps<Payload = unknown> = Menu.Trigger.Props<Payload>

/**
 * The button that opens the menu; unstyled.
 * @example <DropdownMenuTrigger render={<Button variant="outline" />}>Actions</DropdownMenuTrigger>
 */
export function DropdownMenuTrigger<Payload>(props: DropdownMenuTriggerProps<Payload>) {
  return <Menu.Trigger {...props} data-slot="dropdown-menu-trigger" />
}

export interface DropdownMenuContentProps extends Menu.Popup.Props {
  /** Side of the trigger to open on; flips to avoid collisions. @default 'bottom' */
  side?: PositionerProps['side']
  /** Distance from the trigger in pixels. @default 4 */
  sideOffset?: PositionerProps['sideOffset']
  /** @default 'start' */
  align?: PositionerProps['align']
  /** @default 0 */
  alignOffset?: PositionerProps['alignOffset']
}

/** The menu popup in a portal, positioned against the trigger. Other props go to the popup. */
export function DropdownMenuContent({
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignOffset = 0,
  className,
  ...props
}: DropdownMenuContentProps) {
  return (
    <Menu.Portal container={usePortalContainer()}>
      <Menu.Positioner
        className={popupStyles.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <Menu.Popup
          {...props}
          data-slot="dropdown-menu-content"
          className={mergeClassName(cx(popupStyles.surface, styles.content), className)}
        />
      </Menu.Positioner>
    </Menu.Portal>
  )
}

export type DropdownMenuGroupProps = Menu.Group.Props

/** Groups related items; label it with DropdownMenuLabel. */
export function DropdownMenuGroup(props: DropdownMenuGroupProps) {
  return <Menu.Group {...props} data-slot="dropdown-menu-group" />
}

export type DropdownMenuLabelProps = Menu.GroupLabel.Props & MenuInsetProps

/** Visible heading and accessible name of its group. Place it inside a group or radio group. */
export function DropdownMenuLabel(props: DropdownMenuLabelProps) {
  return <MenuLabelPart {...props} scope="dropdown-menu" />
}

export type DropdownMenuItemProps = Menu.Item.Props & MenuItemAppearance

/** An action row. Closes the menu on click unless closeOnClick is false. */
export function DropdownMenuItem(props: DropdownMenuItemProps) {
  return <MenuItemPart {...props} scope="dropdown-menu" />
}

export type DropdownMenuLinkItemProps = Menu.LinkItem.Props & MenuItemAppearance

/** A row that renders a native link for navigation. */
export function DropdownMenuLinkItem(props: DropdownMenuLinkItemProps) {
  return <MenuLinkItemPart {...props} scope="dropdown-menu" />
}

export type DropdownMenuCheckboxItemProps = Menu.CheckboxItem.Props

/** A row that toggles a setting, with a check at the inline start. Keeps the menu open. */
export function DropdownMenuCheckboxItem(props: DropdownMenuCheckboxItemProps) {
  return <MenuCheckboxItemPart {...props} scope="dropdown-menu" />
}

export type DropdownMenuRadioGroupProps = Menu.RadioGroup.Props

/** Holds the value of its radio items. */
export function DropdownMenuRadioGroup(props: DropdownMenuRadioGroupProps) {
  return <Menu.RadioGroup {...props} data-slot="dropdown-menu-radio-group" />
}

export type DropdownMenuRadioItemProps = Menu.RadioItem.Props

/** One choice in a radio group, with a dot at the inline start. Keeps the menu open. */
export function DropdownMenuRadioItem(props: DropdownMenuRadioItemProps) {
  return <MenuRadioItemPart {...props} scope="dropdown-menu" />
}

export type DropdownMenuSeparatorProps = Menu.Separator.Props

/** A rule between groups of items. */
export function DropdownMenuSeparator(props: DropdownMenuSeparatorProps) {
  return <MenuSeparatorPart {...props} scope="dropdown-menu" />
}

export type DropdownMenuShortcutProps = ComponentPropsWithRef<'span'>

/** Keyboard hint at the inline end of an item. Display only: it binds no keys. */
export function DropdownMenuShortcut(props: DropdownMenuShortcutProps) {
  return <MenuShortcutPart {...props} scope="dropdown-menu" />
}

export type DropdownMenuSubProps = Menu.SubmenuRoot.Props

/** Groups the parts of a submenu. Renders no element. */
export function DropdownMenuSub(props: DropdownMenuSubProps) {
  return <Menu.SubmenuRoot {...props} />
}

export type DropdownMenuSubTriggerProps = Menu.SubmenuTrigger.Props & MenuInsetProps

/** The row that opens a submenu, with a chevron at the inline end. Opens on hover by default. */
export function DropdownMenuSubTrigger(props: DropdownMenuSubTriggerProps) {
  return <MenuSubTriggerPart {...props} scope="dropdown-menu" />
}

export interface DropdownMenuSubContentProps extends DropdownMenuContentProps {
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
export function DropdownMenuSubContent({
  side = 'inline-end',
  sideOffset = 0,
  align = 'start',
  alignOffset = -5,
  className,
  ...props
}: DropdownMenuSubContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        className={popupStyles.positioner}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <Menu.Popup
          {...props}
          data-slot="dropdown-menu-sub-content"
          className={mergeClassName(
            cx(popupStyles.surface, styles.content, styles.subContent),
            className,
          )}
        />
      </Menu.Positioner>
    </Menu.Portal>
  )
}
