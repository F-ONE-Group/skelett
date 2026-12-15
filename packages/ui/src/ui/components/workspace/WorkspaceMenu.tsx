import { Menu } from '@base-ui/react/menu'
import type { ComponentPropsWithRef } from 'react'
import { cx, mergeClassName } from '../../utils/classNames'
import { buttonStyleProps } from '../button'
import { ChevronDownIcon } from '../Icons'
import itemStyles from '../item.module.css'
import popupStyles from '../popup.module.css'
import styles from './WorkspaceMenu.module.css'

export type WorkspaceMenuProps<Payload = unknown> = Menu.Root.Props<Payload>

/**
 * The menu a workspace's tabs are opened from: every page of the app at a glance, in sections
 * side by side. A menu, so the arrow keys walk its items and typing a name goes to it.
 * Controlled through open/onOpenChange or uncontrolled. Renders no element.
 */
export function WorkspaceMenu<Payload>(props: WorkspaceMenuProps<Payload>) {
  return <Menu.Root {...props} />
}

export type WorkspaceMenuTriggerProps<Payload = unknown> = Menu.Trigger.Props<Payload>

/**
 * The button at the start of the WorkspaceBar that opens the menu: the app's mark, marked with
 * data-icon, and a chevron after it. Give it an aria-label, as it shows no text.
 */
export function WorkspaceMenuTrigger<Payload>({
  className,
  children,
  ...props
}: WorkspaceMenuTriggerProps<Payload>) {
  return (
    <Menu.Trigger
      data-slot="workspace-menu-trigger"
      {...props}
      className={mergeClassName(styles.trigger, className)}
    >
      {children}
      <ChevronDownIcon className={styles.chevron} />
    </Menu.Trigger>
  )
}

export type WorkspaceMenuContentProps = Menu.Popup.Props

/**
 * The menu's panel, below the bar from its start: a WorkspaceMenuActions, a
 * WorkspaceMenuSections and a WorkspaceMenuFooter. Narrower than its sections side by side, it
 * wraps them, and scrolls when it is taller than the room it has.
 */
export function WorkspaceMenuContent({ className, ...props }: WorkspaceMenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner className={popupStyles.positioner} side="bottom" align="start">
        <Menu.Popup
          data-slot="workspace-menu-content"
          {...props}
          className={mergeClassName(cx(popupStyles.surface, styles.content), className)}
        />
      </Menu.Positioner>
    </Menu.Portal>
  )
}

export interface WorkspaceMenuActionsProps extends Menu.Group.Props {
  /** Names the row, before its actions, such as "New". */
  label: string
}

/** A row of actions above the sections, such as what can be started new. */
export function WorkspaceMenuActions({
  label,
  className,
  children,
  ...props
}: WorkspaceMenuActionsProps) {
  return (
    <Menu.Group
      data-slot="workspace-menu-actions"
      {...props}
      className={mergeClassName(styles.actions, className)}
    >
      <Menu.GroupLabel className={styles.actionsLabel}>{label}</Menu.GroupLabel>
      {children}
    </Menu.Group>
  )
}

export type WorkspaceMenuActionProps = Menu.Item.Props

/** One action of a WorkspaceMenuActions, as an outlined button. Mark its icon with data-icon. */
export function WorkspaceMenuAction({ className, ...props }: WorkspaceMenuActionProps) {
  const button = buttonStyleProps({ variant: 'outline', intent: 'neutral', size: 'sm' })
  return (
    <Menu.Item
      {...props}
      {...button}
      data-slot="workspace-menu-action"
      className={mergeClassName(cx(button.className, styles.action), className)}
    />
  )
}

export type WorkspaceMenuSectionsProps = ComponentPropsWithRef<'div'>

/** The sections side by side, as many in a row as fit. */
export function WorkspaceMenuSections({ className, ...props }: WorkspaceMenuSectionsProps) {
  return (
    <div
      data-slot="workspace-menu-sections"
      {...props}
      className={cx(styles.sections, className)}
    />
  )
}

export interface WorkspaceMenuSectionProps extends Menu.Group.Props {
  /** The section's heading, which also names its group. */
  title: string
}

/** One column of items under a heading. */
export function WorkspaceMenuSection({
  title,
  className,
  children,
  ...props
}: WorkspaceMenuSectionProps) {
  return (
    <Menu.Group
      data-slot="workspace-menu-section"
      {...props}
      className={mergeClassName(styles.section, className)}
    >
      <Menu.GroupLabel className={styles.sectionTitle}>{title}</Menu.GroupLabel>
      {children}
    </Menu.Group>
  )
}

export type WorkspaceMenuItemProps = Menu.Item.Props

/** A page to open, as a row with its icon, marked with data-icon, and its name. */
export function WorkspaceMenuItem({ className, ...props }: WorkspaceMenuItemProps) {
  return (
    <Menu.Item
      data-slot="workspace-menu-item"
      {...props}
      className={mergeClassName(cx(itemStyles.item, styles.item), className)}
    />
  )
}

export type WorkspaceMenuShortcutProps = ComponentPropsWithRef<'span'>

/** The keys that open an item's page without the menu, at the end of its row. */
export function WorkspaceMenuShortcut({ className, ...props }: WorkspaceMenuShortcutProps) {
  return (
    <span
      data-slot="workspace-menu-shortcut"
      {...props}
      className={cx(itemStyles.shortcut, className)}
    />
  )
}

export type WorkspaceMenuFooterProps = ComponentPropsWithRef<'div'>

/** A line along the menu's bottom, such as a hint or a setting. */
export function WorkspaceMenuFooter({ className, ...props }: WorkspaceMenuFooterProps) {
  return (
    <div data-slot="workspace-menu-footer" {...props} className={cx(styles.footer, className)} />
  )
}
