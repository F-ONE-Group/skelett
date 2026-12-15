import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { mergeClassName } from '../../utils/classNames'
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
   * default: a subtle track with the active tab raised as a pill.
   * line: no track; the active tab is underlined (a side bar when vertical).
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

/** The panel shown while the trigger with the same value is active. Focusable for keyboard users. */
export function TabsContent({ className, ...props }: TabsContentProps) {
  return (
    <BaseTabs.Panel
      {...props}
      data-slot="tabs-content"
      className={mergeClassName(styles.content, className)}
    />
  )
}
