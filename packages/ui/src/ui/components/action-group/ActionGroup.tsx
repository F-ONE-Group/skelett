import { use, useRef, useState } from 'react'
import type { ReactElement, ReactNode, RefObject } from 'react'
import { cx } from '../../utils/classNames'
import { headingLineOf } from '../../utils/headingLine'
import { MayContext } from '../access/mayContext'
import type { Requirement } from '../access/may'
import { Button } from '../button'
import type { ButtonAppearance, ButtonSize } from '../button'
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
import { ActionFeedback } from './ActionFeedback'
import styles from './ActionGroup.module.css'
import { useActionRun } from './useActionRun'
import type { ActionRun } from './useActionRun'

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
  /**
   * While it is being done: it shows a spinner and cannot be done again. An action that returns
   * a promise from onSelect shows this by itself.
   */
  loading?: boolean
  /**
   * Does it. Where it takes time, it returns a promise: the action then shows a spinner until
   * the promise settles, and no other action of its place starts meanwhile. A promise that
   * rejects is a refusal: its reason shows where the action was started, and stays until it is
   * tried again. The reason is the error's detail, as an API client's error carries the
   * server's; without one, failed stands, and the error still reaches the console.
   */
  onSelect?: () => void | Promise<unknown>
  /** Asks before it is done, as what cannot be undone does. */
  confirm?: ActionConfirm
  /**
   * The permission it asks for, by its name, or with the scope it is held in. Whoever does not
   * hold it is not shown the action: it is left out of its group or menu, as the API would
   * refuse it. Inside an AccessProvider; without one, every action shows.
   */
  requires?: Requirement
  /**
   * Said in a toast once it is done: for what the page does not show by itself, such as that a
   * mail was sent. Leave it out where the page shows the result.
   */
  done?: string
  /**
   * Why it could not be done, where the error says no reason: "Could not plan the tour".
   * @default the messages' actionGroup.failed: 'That did not work'
   */
  failed?: string
  /** Where it leads instead of doing something here: a link, such as a router's Link. */
  link?: ReactElement
  /**
   * Actions of one section stand together in the menu, with a rule before the next section:
   * what adds, what moves, what removes.
   */
  section?: string
}

/** What an action asks before it is done, in a dialog that stays open while it runs. */
export interface ActionConfirm {
  /** The question, naming what it is done to: "Take Anna Huber out of the organization?". */
  title: string
  /** What doing it means, in a line or two: what is lost, who is told. */
  description?: ReactNode
  /** The button that does it. @default the action's label */
  label?: string
  /** The button that leaves it. @default the messages' actionGroup.cancel: 'Cancel' */
  cancelLabel?: string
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
 * room for one control, such as a list's item, a table's row or a timeline's step. The button
 * shows a spinner while one of them runs, and why one was refused stands under it.
 */
export function ActionMenu({ actions: all, ...props }: ActionMenuProps) {
  const actions = usePermitted(all)
  const run = useActionRun()
  const button = useRef<HTMLButtonElement>(null)
  if (actions.length === 0) return null
  return (
    <>
      <Menu actions={actions} run={run} button={button} {...props} />
      <ActionFeedback run={run} actions={actions} anchor={button} />
    </>
  )
}

/** The actions the signed-in person may do: without the ones that ask for what they lack. */
function usePermitted(actions: readonly Action[]): readonly Action[] {
  const may = use(MayContext)
  return actions.filter((action) => may.meets(action.requires))
}

interface MenuProps extends ActionMenuProps {
  run: ActionRun
  button?: RefObject<HTMLButtonElement | null>
}

/** The menu by itself, run by what holds it: an ActionMenu, or the group it is the rest of. */
function Menu({ actions, run, button, label, size = 'sm', disabled, className }: MenuProps) {
  const moreActions = use(ComponentMessagesContext).actionGroup.moreActions
  if (actions.length === 0) return null
  const running = actions.some((action) => action.key === run.running)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            ref={button}
            type="button"
            variant="outline"
            size={size}
            iconOnly
            loading={running}
            className={className}
          />
        }
        aria-label={label ?? moreActions}
        title={label ?? moreActions}
        disabled={disabled || (run.running !== null && !running)}
      >
        {running ? <Spinner data-icon="" /> : <MoreHorizontalIcon data-icon="" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action, index) => (
          <MenuAction
            key={action.key}
            action={action}
            run={run}
            ruled={index > 0 && action.section !== actions[index - 1].section}
          />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MenuAction({ action, run, ruled }: { action: Action; run: ActionRun; ruled: boolean }) {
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
        <DropdownMenuItem
          intent={action.intent}
          disabled={disabled}
          onClick={() => run.select(action)}
        >
          {content}
        </DropdownMenuItem>
      )}
    </>
  )
}

export interface ActionGroupProps {
  /**
   * The actions, in the order of how often they are done: the first is the main one. An app
   * leaves out what cannot be done now, or disables it; what the person may not do, the group
   * leaves out itself, by the action's requires.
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
 *
 * An action says what it does and the group does the rest: it asks first where the action says
 * so, shows it running, lets no other start meanwhile, and shows why it was refused under the
 * group until it is tried again. A page keeps no state for any of it.
 */
export function ActionGroup({ actions: all, label, size, className }: ActionGroupProps) {
  const actions = usePermitted(all)
  const [roomy, setRoomy] = useState(false)
  const run = useActionRun()
  const root = useRef<HTMLDivElement>(null)
  // Measured on the heading line the group stands in, or else on its parent.
  const measure = (element: HTMLDivElement | null) => {
    root.current = element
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
      {buttons.map((action, index) => {
        const loading = action.loading || run.running === action.key
        return (
          <Button
            key={action.key}
            type="button"
            size={size}
            // What cannot be undone never stands as the main button, even when it is the first.
            variant={index === 0 && action.intent !== 'danger' ? 'solid' : 'outline'}
            intent={action.intent ?? (index === 0 ? 'accent' : 'neutral')}
            disabled={action.disabled || (run.running !== null && !loading)}
            loading={loading}
            onClick={action.link ? undefined : () => run.select(action)}
            {...(action.link ? { render: action.link, nativeButton: false } : {})}
          >
            {loading ? <Spinner data-icon="inline-start" /> : action.icon}
            {action.label}
          </Button>
        )
      })}
      <Menu actions={rest} run={run} label={label} size={size ?? 'md'} />
      <ActionFeedback run={run} actions={actions} anchor={root} />
    </div>
  )
}

export interface ActionButtonProps
  extends
    ButtonAppearance,
    Pick<Action, 'onSelect' | 'confirm' | 'done' | 'failed' | 'disabled' | 'requires'> {
  /** What it does, in a word or two. A button that is an icon alone has none. */
  children?: ReactNode
  /**
   * Before the label, marked with data-icon, or all there is of an iconOnly button. While the
   * action runs, the spinner stands in its place.
   */
  icon?: ReactNode
  /** What a screen reader calls a button that is an icon alone. */
  'aria-label'?: string
  /** What hovering over a button that is an icon alone says of it. */
  title?: string
  className?: string
}

/**
 * One action as a button by itself, where a group would be too much: in a panel's header, a
 * list's row, or among a step's fields. It does what an action of an ActionGroup does: asks
 * first where it says so, shows a spinner while it runs, and shows why it was refused under
 * itself until it is tried again. A second action is variant="outline". With requires, whoever
 * does not hold the permission is shown no button.
 */
export function ActionButton({
  onSelect,
  confirm,
  done,
  failed,
  disabled,
  requires,
  icon,
  children,
  ...props
}: ActionButtonProps) {
  const permitted = use(MayContext).meets(requires)
  const run = useActionRun()
  const button = useRef<HTMLButtonElement>(null)
  // What the button says where its content is more than a text, such as an icon before one: read
  // off the button as it is pressed, for the dialog that asks first.
  const [said, setSaid] = useState('')
  const action: Action = {
    key: 'action',
    label: typeof children === 'string' ? children : (props['aria-label'] ?? said),
    intent: props.intent,
    onSelect,
    confirm,
    done,
    failed,
  }
  const loading = run.running !== null
  if (!permitted) return null
  return (
    <>
      <Button
        ref={button}
        type="button"
        {...props}
        disabled={disabled}
        loading={loading}
        onClick={() => {
          setSaid(button.current?.textContent ?? '')
          run.select(action)
        }}
      >
        {loading ? <Spinner data-icon={props.iconOnly ? '' : 'inline-start'} /> : icon}
        {children}
      </Button>
      <ActionFeedback run={run} actions={[action]} anchor={button} />
    </>
  )
}
