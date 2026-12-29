import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { useEffect, useId } from 'react'
import { mergeClassName } from '../../utils/classNames'
import { revealEvent } from '../../utils/reveal'
import styles from './Tabs.module.css'

export type TabsListVariant = 'default' | 'line'

export type TabsProps = BaseTabs.Root.Props

/**
 * Groups a tab list with its panels. Pass value/onValueChange to control the active tab.
 * orientation sets the layout and the arrow keys that move between tabs.
 */
export function Tabs({ className, ...props }: TabsProps) {
  return (
    <BaseTabs.Root {...props} data-slot="tabs" className={mergeClassName(styles.root, className)} />
  )
}

export interface TabsListProps extends BaseTabs.List.Props {
  /**
   * default: a subtle track with the active tab raised as a pill, to switch how one thing is
   * shown.
   * line: the tabs of a part of a page, which is a white frame as a Section is: different
   * things about one record, one at a time. The tabs are its bar; what they open pads itself.
   * @default 'default'
   */
  variant?: TabsListVariant
}

/** The row or column of triggers. Renders the animated active-tab indicator after its children. */
export function TabsList({ variant = 'default', className, children, ...props }: TabsListProps) {
  return (
    <BaseTabs.List
      {...props}
      data-slot="tabs-list"
      data-variant={variant}
      className={mergeClassName(styles.list, className)}
    >
      {children}
      <BaseTabs.Indicator data-slot="tabs-indicator" className={styles.indicator} />
    </BaseTabs.List>
  )
}

export interface TabsTriggerProps extends BaseTabs.Tab.Props {
  /**
   * Replaces the tab element while preserving its styles and behavior.
   * Set nativeButton={false} when rendering a non-button, such as a router link.
   * @example <TabsTrigger value="stops" nativeButton={false} render={<Link to="stops" />} />
   */
  render?: BaseTabs.Tab.Props['render']
}

/** Activates the panel with the same value. Mark direct child icons with data-icon. */
export function TabsTrigger({ className, ...props }: TabsTriggerProps) {
  return (
    <BaseTabs.Tab
      {...props}
      data-slot="tabs-trigger"
      className={mergeClassName(styles.trigger, className)}
    />
  )
}

export type TabsContentProps = BaseTabs.Panel.Props

/**
 * The panel shown while the trigger with the same value is active. Focusable for keyboard users.
 * With keepMounted it stays as it was left while another is shown, such as a form's fields with
 * their draft, and a field in it that has to be shown, such as one a refused save points to,
 * brings its tab forward first (see focusField).
 */
export function TabsContent({ id, className, ...props }: TabsContentProps) {
  const ownId = useId()
  const panelId = id ?? ownId
  // Something inside asks to be seen: open its tab, and say so by cancelling the event.
  useEffect(() => {
    const panel = document.getElementById(panelId)
    if (!panel) return
    const onReveal = (event: Event) => {
      const tab = document.getElementById(panel.getAttribute('aria-labelledby') ?? '')
      if (!panel.hidden || !tab) return
      event.preventDefault()
      tab.click()
    }
    panel.addEventListener(revealEvent, onReveal)
    return () => panel.removeEventListener(revealEvent, onReveal)
  }, [panelId])
  return (
    <BaseTabs.Panel
      {...props}
      id={panelId}
      data-slot="tabs-content"
      className={mergeClassName(styles.content, className)}
    />
  )
}
