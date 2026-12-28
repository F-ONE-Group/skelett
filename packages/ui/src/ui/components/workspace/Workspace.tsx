import { use, useEffect, useRef, useState } from 'react'
import type { ComponentPropsWithRef, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { MinusIcon, SquareIcon, XIcon } from '../Icons'
import { ComponentMessagesContext } from '../messages'
import { PortalContainerContext } from '../portal'
import styles from './Workspace.module.css'

export type WorkspaceProps = ComponentPropsWithRef<'div'>

/**
 * The frame of an app whose pages are open side by side as tabs, as in an editor: a WorkspaceBar
 * along the top with the tabs, the WorkspacePanes below it, and a StatusBar at the bottom. It
 * fills its size container, or the viewport when there is none; the pages scroll inside their
 * panes.
 */
export function Workspace({ className, ...props }: WorkspaceProps) {
  return <div data-slot="workspace" {...props} className={cx(styles.root, className)} />
}

export type WorkspaceBarProps = ComponentPropsWithRef<'header'>

/**
 * The bar along the top: what opens tabs, such as a WorkspaceMenu, then the WorkspaceTabs, then
 * a WorkspaceBarActions with the controls at its end. It is the app's frame, in the brand's
 * darkest step, and what stands on it is drawn for that. Where the app is a window of its own
 * without a frame, WorkspaceWindowControls come last and the bar is the window's title bar.
 */
export function WorkspaceBar({ className, ...props }: WorkspaceBarProps) {
  return (
    <header
      data-slot="workspace-bar"
      data-frame=""
      {...props}
      className={cx(styles.bar, className)}
    />
  )
}

export type WorkspaceBarActionsProps = ComponentPropsWithRef<'div'>

/** The controls at the bar's end, after the tabs. */
export function WorkspaceBarActions({ className, ...props }: WorkspaceBarActionsProps) {
  return (
    <div
      data-slot="workspace-bar-actions"
      {...props}
      className={cx(styles.barActions, className)}
    />
  )
}

export interface WorkspaceWindowControlsProps extends ComponentPropsWithRef<'div'> {
  onMinimize: () => void
  /** The request to fill the screen, or to go back to the size before when it already does. */
  onToggleMaximize: () => void
  onClose: () => void
}

/**
 * The three buttons of a window's frame, for an app that is a window of its own and has taken
 * the frame off. They end the WorkspaceBar, after its WorkspaceBarActions, each as tall as the
 * bar. The room before them is the bar's and never a tab's: the window can always be held there.
 */
export function WorkspaceWindowControls({
  onMinimize,
  onToggleMaximize,
  onClose,
  className,
  ...props
}: WorkspaceWindowControlsProps) {
  const messages = use(ComponentMessagesContext).workspace
  return (
    <div
      data-slot="workspace-window-controls"
      {...props}
      className={cx(styles.windowControls, className)}
    >
      <button
        type="button"
        aria-label={messages.minimize}
        className={styles.windowControl}
        onClick={onMinimize}
      >
        <MinusIcon />
      </button>
      <button
        type="button"
        aria-label={messages.maximize}
        className={styles.windowControl}
        onClick={onToggleMaximize}
      >
        <SquareIcon />
      </button>
      <button
        type="button"
        aria-label={messages.close}
        data-close=""
        className={styles.windowControl}
        onClick={onClose}
      >
        <XIcon />
      </button>
    </div>
  )
}

export interface WorkspaceTabsProps extends ComponentPropsWithRef<'div'> {
  /** Names the tab list for assistive technology, such as "Open pages". */
  label: string
}

/**
 * The open tabs in a row, which scrolls sideways when they do not fit, also by a mouse's wheel.
 * The arrow keys, Home and End move between the tabs; Enter or Space shows the focused one.
 */
export function WorkspaceTabs({ label, className, onKeyDown, ...props }: WorkspaceTabsProps) {
  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    const step = focusSteps[event.key]
    if (event.defaultPrevented || step === undefined) return
    const tabs = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')]
    const next = tabs[step(tabs.indexOf(event.target as HTMLElement), tabs.length)]
    if (!next) return
    event.preventDefault()
    next.focus()
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      data-slot="workspace-tabs"
      {...props}
      className={cx(styles.tabs, className)}
      onKeyDown={moveFocus}
      // A wheel that only turns up and down moves along the row.
      onWheel={(event) => {
        if (event.deltaX === 0) event.currentTarget.scrollLeft += event.deltaY
      }}
    />
  )
}

/** Where each key takes the focus, from the focused tab's index among count tabs. */
const focusSteps: Record<string, (index: number, count: number) => number> = {
  ArrowLeft: (index, count) => (index - 1 + count) % count,
  ArrowRight: (index, count) => (index + 1) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
}

export interface WorkspaceTabProps {
  /** The tab's id; its WorkspacePane names it as tabId. */
  id: string
  /** The id of the WorkspacePane this tab shows. */
  paneId: string
  /** Whether this is the tab in sight. */
  active: boolean
  /**
   * A tab opened only to look at, in italics: the app replaces it with the next one opened that
   * way. onKeep is the request to keep it, by a double click.
   */
  preview?: boolean
  /** Marks the tab as holding unsaved changes; the mark stands where the close button is. */
  unsaved?: boolean
  /** An icon before the label, marked with data-icon. */
  icon?: ReactNode
  /** The tab's name; the text of what it shows, cut off when it does not fit. */
  label: string
  /** Shown beside the label, such as a Badge with a count. */
  children?: ReactNode
  onSelect: () => void
  /** The request to close the tab: its close button, a middle click, or Delete on the tab. */
  onClose: () => void
  onKeep?: () => void
}

/** One open tab in a WorkspaceTabs. It scrolls itself into sight when it becomes the active one. */
export function WorkspaceTab({
  id,
  paneId,
  active,
  preview = false,
  unsaved = false,
  icon,
  label,
  children,
  onSelect,
  onClose,
  onKeep,
}: WorkspaceTabProps) {
  const messages = use(ComponentMessagesContext).workspace
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (active) root.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])

  const closeOnMiddleClick = (event: MouseEvent) => {
    if (event.button !== 1) return
    event.preventDefault()
    onClose()
  }
  return (
    <div
      ref={root}
      role="presentation"
      data-slot="workspace-tab"
      data-active={active ? '' : undefined}
      data-preview={preview ? '' : undefined}
      data-unsaved={unsaved ? '' : undefined}
      className={styles.tab}
      // A middle click closes the tab; pressing it must not start the browser's autoscroll.
      onMouseDown={(event) => event.button === 1 && event.preventDefault()}
      onAuxClick={closeOnMiddleClick}
    >
      <button
        type="button"
        role="tab"
        id={id}
        aria-selected={active}
        aria-controls={paneId}
        tabIndex={active ? 0 : -1}
        title={label}
        className={styles.tabButton}
        onClick={onSelect}
        onDoubleClick={onKeep}
        onKeyDown={(event) => {
          if (event.key !== 'Delete') return
          event.preventDefault()
          onClose()
        }}
      >
        {icon}
        <span className={styles.tabLabel}>{label}</span>
        {children}
        {unsaved && <span role="img" aria-label={messages.unsaved} className={styles.unsaved} />}
      </button>
      <button
        type="button"
        tabIndex={-1}
        aria-label={messages.closeTab(label)}
        className={styles.tabClose}
        onClick={onClose}
      >
        <XIcon />
      </button>
    </div>
  )
}

export type WorkspacePanesProps = ComponentPropsWithRef<'div'>

/** The area below the bar that the panes share: each fills it, and the active one is in sight. */
export function WorkspacePanes({ className, ...props }: WorkspacePanesProps) {
  return <div data-slot="workspace-panes" {...props} className={cx(styles.panes, className)} />
}

export interface WorkspacePaneProps extends Omit<ComponentPropsWithRef<'div'>, 'id'> {
  /** The pane's id; its WorkspaceTab names it as paneId. */
  id: string
  /** The id of the WorkspaceTab that shows this pane. */
  tabId: string
  /** Whether this is the pane in sight. */
  active: boolean
}

/**
 * One tab's page, as the <main> of the app while it is in sight. A pane that is not in sight
 * stays mounted and laid out, only hidden: showing it again changes nothing but its visibility,
 * so it is there at once, as it was left, scrolled where it was. What the page floats above
 * itself, such as a dialog or a sheet, mounts inside its pane, covers only the pane and is hidden
 * with it. Put a PageContainer inside, which scrolls the page.
 */
export function WorkspacePane({
  id,
  tabId,
  active,
  className,
  children,
  ...props
}: WorkspacePaneProps) {
  const [pane, setPane] = useState<HTMLDivElement | null>(null)
  return (
    <div
      ref={setPane}
      role="tabpanel"
      id={id}
      aria-labelledby={tabId}
      data-slot="workspace-pane"
      data-active={active ? '' : undefined}
      inert={!active}
      {...props}
      className={cx(styles.pane, className)}
    >
      <PortalContainerContext value={pane}>
        <main className={styles.page}>{children}</main>
      </PortalContainerContext>
    </div>
  )
}

export type WorkspaceEmptyProps = ComponentPropsWithRef<'div'>

/** What the panes' area says while no tab is open, such as how to open one. */
export function WorkspaceEmpty({ className, ...props }: WorkspaceEmptyProps) {
  return <div data-slot="workspace-empty" {...props} className={cx(styles.empty, className)} />
}
