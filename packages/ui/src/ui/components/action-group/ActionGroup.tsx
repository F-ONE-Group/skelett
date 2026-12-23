import { use, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { headingLineOf } from '../../utils/headingLine'
import { Button } from '../button'
import type { ButtonSize } from '../button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu'
import { MoreHorizontalIcon } from '../Icons'
import type { Intent } from '../intent'
import { ComponentMessagesContext } from '../messages'
import { Spinner } from '../spinner'
import styles from './ActionGroup.module.css'

/** One thing that can be done to what the actions stand by. */
export interface Action {
  /** Tells the action from the others of its group. */
  key: string
  /** What it does, in a word or two: "Remove". */
  label: string
  /** Before the label, marked with data-icon. */
  icon?: ReactNode
  /** Its colour family, such as danger for what cannot be undone. */
  intent?: Intent
  disabled?: boolean
  /** While it is being done: it shows a spinner and cannot be done again. */
  loading?: boolean
  /** Does it. */
  onSelect?: () => void
  /** Where it leads instead of doing something here: a link, such as a router's Link. */
  link?: ReactElement
  /**
   * Actions of one section stand together in the menu, with a rule before the next section:
   * what adds, what moves, what removes.
   */
  section?: string
}

export interface ActionMenuProps {
  /** The actions, the usual ones first. An empty list shows nothing. */
  actions: readonly Action[]
  /**
   * Names the menu's button, and says what the actions are of: "Item 2: actions".
   * @default the messages' actionGroup.moreActions: 'More actions'
   */
  label?: string
  /** @default 'sm' */
  size?: ButtonSize
  disabled?: boolean
  className?: string
}

/**
 * The actions of one thing under one button, which opens them as a menu: for where there is
 * room for one control, such as a list's item, a table's row or a timeline's step.
 */
export function ActionMenu({ actions, label, size = 'sm', disabled, className }: ActionMenuProps) {
  const moreActions = use(ComponentMessagesContext).actionGroup.moreActions
  if (actions.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            intent="neutral"
            size={size}
            iconOnly
            className={className}
          />
        }
        aria-label={label ?? moreActions}
        title={label ?? moreActions}
        disabled={disabled}
      >
        <MoreHorizontalIcon data-icon="" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action, index) => (
          <MenuAction
            key={action.key}
            action={action}
            ruled={index > 0 && action.section !== actions[index - 1].section}
          />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MenuAction({ action, ruled }: { action: Action; ruled: boolean }) {
  const content = (
    <>
      {action.loading ? <Spinner data-icon="" /> : action.icon}
      {action.label}
    </>
  )
  const disabled = action.disabled || action.loading
  return (
    <>
      {ruled && <DropdownMenuSeparator />}
      {action.link && !disabled ? (
        <DropdownMenuLinkItem intent={action.intent} render={action.link}>
          {content}
        </DropdownMenuLinkItem>
      ) : (
        <DropdownMenuItem intent={action.intent} disabled={disabled} onClick={action.onSelect}>
          {content}
        </DropdownMenuItem>
      )}
    </>
  )
}

export interface ActionGroupProps {
  /**
   * The actions, in the order of how often they are done: the first is the main one. An app
   * leaves out what cannot be done now, or disables it.
   */
  actions: readonly Action[]
  /**
   * Names the menu of the actions that are not buttons.
   * @default the messages' actionGroup.moreActions: 'More actions'
   */
  label?: string
  /** @default 'md' */
  size?: ButtonSize
  className?: string
}

/** From this width of what holds the group on, the second action is a button too. */
const roomForSecond = 40

/**
 * What is done to a record or a part of a page, as a group at the end of its heading: the main
 * action as a button, the second as a button where there is room for it, and the rest under
 * More actions. An action of the danger intent is outlined wherever it stands. The group answers
 * to the width of the heading it is in, a page's, a section's or an open record's, not the
 * screen's, so it is the same in a narrow pane as on a phone: every action stays reachable, by
 * the menu. Anywhere else it answers to the width of what holds it.
 */
export function ActionGroup({ actions, label, size, className }: ActionGroupProps) {
  const [roomy, setRoomy] = useState(false)
  // Measured on the heading line the group stands in, or else on its parent.
  const measure = (element: HTMLDivElement | null) => {
    if (!element) return
    const bounds = headingLineOf(element) ?? element.parentElement
    if (!bounds) return
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const observer = new ResizeObserver(([entry]) =>
      setRoomy(entry.contentRect.width >= roomForSecond * rem),
    )
    observer.observe(bounds)
    return () => observer.disconnect()
  }
  if (actions.length === 0) return null
  const buttons = actions.slice(0, roomy ? 2 : 1)
  const rest = actions.slice(buttons.length)
  return (
    <div ref={measure} data-slot="action-group" className={cx(styles.root, className)}>
      {buttons.map((action, index) => (
        <Button
          key={action.key}
          type="button"
          size={size}
          // What cannot be undone never stands as the main button, even when it is the first.
          variant={index === 0 && action.intent !== 'danger' ? 'solid' : 'outline'}
          intent={action.intent ?? (index === 0 ? 'accent' : 'neutral')}
          disabled={action.disabled}
          loading={action.loading}
          onClick={action.link ? undefined : action.onSelect}
          {...(action.link ? { render: action.link, nativeButton: false } : {})}
        >
          {action.loading ? <Spinner data-icon="inline-start" /> : action.icon}
          {action.label}
        </Button>
      ))}
      <ActionMenu actions={rest} label={label} size={size ?? 'md'} />
    </div>
  )
}
