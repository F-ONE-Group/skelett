import { Menu } from '@base-ui/react/menu'
import type { ComponentPropsWithRef } from 'react'
import { cx, mergeClassName } from '../../utils/classNames'
import { CheckIcon, ChevronRightIcon, DotIcon } from '../Icons'
import type { Intent } from '../intent'
import itemStyles from '../item.module.css'
import styles from './DropdownMenu.module.css'

/*
 * Styled rows shared by DropdownMenu and ContextMenu. Base UI's ContextMenu re-exports Menu's
 * item parts, so both components render these and differ only in their data-slot prefix.
 * Not exported publicly; each component wraps them under its own names.
 */

/** The public component a part renders for, used as its data-slot prefix. */
export type MenuScope = 'dropdown-menu' | 'context-menu'

interface Scoped {
  scope: MenuScope
}

export interface MenuInsetProps {
  /** Indents the row to line up with rows that start with an icon or indicator. */
  inset?: boolean
}

export interface MenuItemAppearance extends MenuInsetProps {
  /** Color family for the row, such as `danger` for destructive actions. Unset rows use the default text color. */
  intent?: Intent
}

export function MenuLabelPart({
  scope,
  inset = false,
  className,
  ...props
}: Menu.GroupLabel.Props & MenuInsetProps & Scoped) {
  return (
    <Menu.GroupLabel
      {...props}
      data-slot={`${scope}-label`}
      data-inset={inset ? '' : undefined}
      className={mergeClassName(styles.label, className)}
    />
  )
}

export function MenuItemPart({
  scope,
  inset = false,
  intent,
  className,
  ...props
}: Menu.Item.Props & MenuItemAppearance & Scoped) {
  return (
    <Menu.Item
      {...props}
      data-slot={`${scope}-item`}
      data-inset={inset ? '' : undefined}
      data-intent={intent}
      className={mergeClassName(itemStyles.item, className)}
    />
  )
}

export function MenuLinkItemPart({
  scope,
  inset = false,
  intent,
  className,
  ...props
}: Menu.LinkItem.Props & MenuItemAppearance & Scoped) {
  return (
    <Menu.LinkItem
      {...props}
      data-slot={`${scope}-link-item`}
      data-inset={inset ? '' : undefined}
      data-intent={intent}
      className={mergeClassName(cx(itemStyles.item, styles.linkItem), className)}
    />
  )
}

export function MenuCheckboxItemPart({
  scope,
  className,
  children,
  ...props
}: Menu.CheckboxItem.Props & Scoped) {
  return (
    <Menu.CheckboxItem
      {...props}
      data-slot={`${scope}-checkbox-item`}
      className={mergeClassName(cx(itemStyles.item, styles.indicatorItem), className)}
    >
      <Menu.CheckboxItemIndicator
        data-slot={`${scope}-checkbox-item-indicator`}
        className={styles.indicator}
      >
        <CheckIcon />
      </Menu.CheckboxItemIndicator>
      {children}
    </Menu.CheckboxItem>
  )
}

export function MenuRadioItemPart({
  scope,
  className,
  children,
  ...props
}: Menu.RadioItem.Props & Scoped) {
  return (
    <Menu.RadioItem
      {...props}
      data-slot={`${scope}-radio-item`}
      className={mergeClassName(cx(itemStyles.item, styles.indicatorItem), className)}
    >
      <Menu.RadioItemIndicator
        data-slot={`${scope}-radio-item-indicator`}
        className={styles.indicator}
      >
        <DotIcon />
      </Menu.RadioItemIndicator>
      {children}
    </Menu.RadioItem>
  )
}

export function MenuSeparatorPart({ scope, className, ...props }: Menu.Separator.Props & Scoped) {
  return (
    <Menu.Separator
      {...props}
      data-slot={`${scope}-separator`}
      className={mergeClassName(itemStyles.separator, className)}
    />
  )
}

export function MenuShortcutPart({
  scope,
  className,
  ...props
}: ComponentPropsWithRef<'span'> & Scoped) {
  return (
    <span
      {...props}
      data-slot={`${scope}-shortcut`}
      className={cx(itemStyles.shortcut, className)}
    />
  )
}

export function MenuSubTriggerPart({
  scope,
  inset = false,
  className,
  children,
  ...props
}: Menu.SubmenuTrigger.Props & MenuInsetProps & Scoped) {
  return (
    <Menu.SubmenuTrigger
      {...props}
      data-slot={`${scope}-sub-trigger`}
      data-inset={inset ? '' : undefined}
      className={mergeClassName(cx(itemStyles.item, styles.subTrigger), className)}
    >
      {children}
      <ChevronRightIcon className={styles.chevron} />
    </Menu.SubmenuTrigger>
  )
}
