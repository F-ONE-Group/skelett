import { Drawer } from '@base-ui/react/drawer'
import { mergeProps } from '@base-ui/react/merge-props'
import { Separator as BaseSeparator } from '@base-ui/react/separator'
import { useRender } from '@base-ui/react/use-render'
import {
  use,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ComponentPropsWithRef } from 'react'
import { Button } from '../button'
import type { ButtonProps } from '../button'
import { cx, mergeClassName } from '../../utils/classNames'
import { PanelLeftIcon } from '../Icons'
import { Input } from '../input'
import { ComponentMessagesContext } from '../messages'
import type { InputProps } from '../input'
import { Skeleton } from '../skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../tooltip'
import type { TooltipContentProps } from '../tooltip'
import { SidebarContext, SidebarSideContext, useSidebarContext } from './context'
import type { SidebarContextInternal } from './context'
import { useIsMobile } from './useIsMobile'
import styles from './Sidebar.module.css'
import partStyles from './SidebarParts.module.css'
import sheetStyles from './SidebarSheet.module.css'

export interface SidebarProviderProps extends ComponentPropsWithRef<'div'> {
  /**
   * Initial desktop state when uncontrolled.
   * @default true
   */
  defaultOpen?: boolean
  /**
   * Controlled desktop state; pair it with onOpenChange. Skelett stores nothing, so persist
   * the state there, e.g. in a user setting, and pass it back as open.
   */
  open?: boolean
  /** Called with each requested desktop state: trigger, rail, Ctrl/Cmd+B, or setOpen. */
  onOpenChange?: (open: boolean) => void
}

/**
 * Holds the sidebar state and renders the layout wrapper that hosts Sidebar and SidebarInset.
 * Ctrl+B (Cmd+B on macOS) toggles the sidebar. Menu tooltips share a TooltipProvider without delay.
 */
export function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  className,
  ...props
}: SidebarProviderProps) {
  const isMobile = useIsMobile()
  const [openMobile, setOpenMobile] = useState(false)
  const [open, setOpen] = useDesktopOpen(defaultOpen, openProp, onOpenChange)
  const portalContainer = useRef<HTMLDivElement | null>(null)

  const toggleSidebar = useCallback(() => {
    if (isMobile) setOpenMobile((current) => !current)
    else setOpen(!open)
  }, [isMobile, open, setOpen])

  useSidebarShortcut(toggleSidebar)

  const value = useMemo<SidebarContextInternal>(
    () => ({
      state: open ? 'expanded' : 'collapsed',
      open,
      setOpen,
      openMobile,
      setOpenMobile,
      isMobile,
      toggleSidebar,
      portalContainer,
    }),
    [open, setOpen, openMobile, isMobile, toggleSidebar],
  )

  // useRender merges the caller's ref with the portal container ref.
  const wrapper = useRender({
    defaultTagName: 'div',
    ref: portalContainer,
    props: { 'data-slot': 'sidebar-wrapper', ...props, className: cx(styles.wrapper, className) },
  })

  return (
    <SidebarContext.Provider value={value}>
      <TooltipProvider delay={0}>{wrapper}</TooltipProvider>
    </SidebarContext.Provider>
  )
}

/** The desktop state: the caller's when controlled, otherwise kept here. */
function useDesktopOpen(
  defaultOpen: boolean,
  openProp: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(nextOpen)
      onOpenChange?.(nextOpen)
    },
    [openProp, onOpenChange],
  )
  return [openProp ?? uncontrolledOpen, setOpen] as const
}

/** Ctrl+B, or Cmd+B on macOS, runs the toggle. */
function useSidebarShortcut(toggle: () => void) {
  const onShortcut = useEffectEvent(toggle)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // A handled event belongs to someone else, such as an editor's bold command or another provider.
      if (event.defaultPrevented || event.altKey || event.shiftKey) return
      if (!(event.metaKey || event.ctrlKey) || (event.key !== 'b' && event.key !== 'B')) return
      event.preventDefault()
      onShortcut()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}

export type SidebarSide = 'left' | 'right'
export type SidebarVariant = 'sidebar' | 'floating' | 'inset'
export type SidebarCollapsible = 'offcanvas' | 'icon' | 'none'

export interface SidebarProps extends ComponentPropsWithRef<'div'> {
  /**
   * Physical edge, like the sheet's swipe direction. In right-to-left layouts, use 'right'
   * for a sidebar at the start. Render it before SidebarInset for the start edge.
   * @default 'left'
   */
  side?: SidebarSide
  /**
   * 'floating' adds a rounded, bordered panel; 'inset' turns SidebarInset into a raised card.
   * @default 'sidebar'
   */
  variant?: SidebarVariant
  /**
   * How the desktop sidebar collapses: off screen, to an icon rail, or not at all.
   * 'none' renders a static column on every viewport, without a mobile sheet.
   * @default 'offcanvas'
   */
  collapsible?: SidebarCollapsible
}

/**
 * The sidebar panel, the app's frame: it is drawn in the brand's darkest step, what it holds
 * for that, and the open page's row in white. On desktop it is a fixed column with a spacer
 * that reserves its width; below --viewport-md it becomes a modal sheet from the same side.
 * className and other props go to the fixed container, the sheet popup, or the static column.
 */
export function Sidebar({
  side = 'left',
  variant = 'sidebar',
  collapsible = 'offcanvas',
  className,
  children,
  ...props
}: SidebarProps) {
  const { isMobile, state } = useSidebarContext()

  if (collapsible === 'none') {
    return (
      <div data-slot="sidebar" data-frame="" {...props} className={cx(styles.static, className)}>
        {children}
      </div>
    )
  }

  if (isMobile) {
    return (
      <SidebarSheet side={side} className={className} {...props}>
        {children}
      </SidebarSheet>
    )
  }

  return (
    <div
      data-slot="sidebar"
      data-state={state}
      data-collapsible={state === 'collapsed' ? collapsible : undefined}
      data-variant={variant}
      data-side={side}
      className={styles.root}
    >
      <div data-slot="sidebar-gap" className={styles.gap} />
      <div
        data-slot="sidebar-container"
        data-side={side}
        data-frame=""
        {...props}
        className={cx(styles.container, className)}
      >
        <div data-slot="sidebar-inner" className={styles.inner}>
          <SidebarSideContext.Provider value={side}>{children}</SidebarSideContext.Provider>
        </div>
      </div>
    </div>
  )
}

/** The sidebar on mobile: a modal sheet from its side, portalled into the provider's wrapper. */
function SidebarSheet({
  side,
  className,
  children,
  ...props
}: ComponentPropsWithRef<'div'> & { side: SidebarSide }) {
  const messages = use(ComponentMessagesContext).sidebar
  const { openMobile, setOpenMobile, portalContainer } = useSidebarContext()

  return (
    <Drawer.Root open={openMobile} onOpenChange={setOpenMobile} swipeDirection={side}>
      <Drawer.Portal container={portalContainer}>
        <Drawer.Backdrop className={sheetStyles.backdrop} />
        <Drawer.Viewport className={sheetStyles.viewport}>
          <Drawer.Popup
            data-slot="sidebar"
            data-mobile=""
            data-side={side}
            data-frame=""
            {...props}
            className={cx(sheetStyles.sheet, className)}
          >
            <Drawer.Title className={sheetStyles.visuallyHidden}>{messages.title}</Drawer.Title>
            <Drawer.Description className={sheetStyles.visuallyHidden}>
              {messages.description}
            </Drawer.Description>
            <Drawer.Content data-slot="sidebar-inner" className={sheetStyles.sheetInner}>
              <SidebarSideContext.Provider value={side}>{children}</SidebarSideContext.Provider>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

export type SidebarTriggerProps = ButtonProps

/**
 * Toggles the sidebar: a ghost, small, icon-only Skelett Button named by the messages'
 * sidebar.toggle, with aria-expanded. Children replace the panel icon; mark them with data-icon.
 */
export function SidebarTrigger({ onClick, children, ...props }: SidebarTriggerProps) {
  const messages = use(ComponentMessagesContext).sidebar
  const { isMobile, open, openMobile, toggleSidebar } = useSidebarContext()

  return (
    <Button
      variant="ghost"
      size="sm"
      iconOnly
      aria-label={messages.toggle}
      aria-expanded={isMobile ? openMobile : open}
      // Button stamps data-slot="button" over its props, so the slot goes on the rendered element.
      render={(buttonProps) => <button {...buttonProps} data-slot="sidebar-trigger" />}
      {...props}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) toggleSidebar()
      }}
    >
      {children ?? <PanelLeftIcon data-icon="only" className={styles.triggerIcon} />}
    </Button>
  )
}

export type SidebarRailProps = ComponentPropsWithRef<'button'>

/**
 * A thin hit area along the sidebar's inner edge that toggles it on click. Pointer only:
 * it is out of the tab order, so keep a SidebarTrigger for keyboard users.
 */
export function SidebarRail({ className, onClick, ...props }: SidebarRailProps) {
  const messages = use(ComponentMessagesContext).sidebar
  const { toggleSidebar } = useSidebarContext()

  return (
    <button
      type="button"
      data-slot="sidebar-rail"
      aria-label={messages.toggle}
      title={messages.toggle}
      tabIndex={-1}
      {...props}
      className={cx(styles.rail, className)}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) toggleSidebar()
      }}
    />
  )
}

export interface SidebarInsetProps extends useRender.ComponentProps<'main'> {
  /**
   * Replaces the default <main>, e.g. with a <div> when the page already has a main landmark.
   * Custom components must forward the supplied props, children, and ref.
   */
  render?: useRender.ComponentProps<'main'>['render']
}

const insetProps = { className: styles.inset, 'data-slot': 'sidebar-inset' }

/** The main content beside the sidebar; a raised card next to an inset sidebar on desktop. */
export function SidebarInset({ render, ...props }: SidebarInsetProps) {
  return useRender({
    defaultTagName: 'main',
    render,
    props: mergeProps<'main'>(insetProps, props),
  })
}

export type SidebarInputProps = InputProps

/** A Skelett Input sized for the sidebar (size sm by default). */
export function SidebarInput({ size = 'sm', ...props }: SidebarInputProps) {
  return (
    <Input
      size={size}
      // Input stamps data-slot="input" over its props, so the slot goes on the rendered element.
      render={(inputProps) => <input {...inputProps} data-slot="sidebar-input" />}
      {...props}
    />
  )
}

export type SidebarHeaderProps = ComponentPropsWithRef<'div'>

/** Stays at the top of the sidebar, above the scrolling SidebarContent. */
export function SidebarHeader({ className, ...props }: SidebarHeaderProps) {
  return <div data-slot="sidebar-header" {...props} className={cx(partStyles.header, className)} />
}

export type SidebarFooterProps = ComponentPropsWithRef<'div'>

/** Stays at the bottom of the sidebar, below the scrolling SidebarContent. */
export function SidebarFooter({ className, ...props }: SidebarFooterProps) {
  return <div data-slot="sidebar-footer" {...props} className={cx(partStyles.footer, className)} />
}

export type SidebarSeparatorProps = BaseSeparator.Props

/** A Base UI separator between sidebar sections, inset from both edges. */
export function SidebarSeparator({ className, ...props }: SidebarSeparatorProps) {
  return (
    <BaseSeparator
      data-slot="sidebar-separator"
      {...props}
      className={mergeClassName(partStyles.separator, className)}
    />
  )
}

export type SidebarContentProps = ComponentPropsWithRef<'div'>

/** The scrolling region between header and footer that holds the groups. */
export function SidebarContent({ className, ...props }: SidebarContentProps) {
  return <div data-slot="sidebar-content" {...props} className={cx(styles.content, className)} />
}

export type SidebarGroupProps = ComponentPropsWithRef<'div'>

/** A section of the sidebar: an optional label and action above its content. */
export function SidebarGroup({ className, ...props }: SidebarGroupProps) {
  return <div data-slot="sidebar-group" {...props} className={cx(styles.group, className)} />
}

export interface SidebarGroupLabelProps extends useRender.ComponentProps<'div'> {
  /**
   * Replaces the default <div>, e.g. with a heading or a collapsible trigger.
   * Custom components must forward the supplied props, children, and ref.
   * @example <SidebarGroupLabel render={<h2 />}>Operations</SidebarGroupLabel>
   */
  render?: useRender.ComponentProps<'div'>['render']
}

// Declared outside the literal arguments: React's prop types don't list data attributes.
const groupLabelProps = { className: styles.groupLabel, 'data-slot': 'sidebar-group-label' }

/** The group's heading; it slides out of view while the sidebar is collapsed to icons. */
export function SidebarGroupLabel({ render, ...props }: SidebarGroupLabelProps) {
  return useRender({
    defaultTagName: 'div',
    render,
    props: mergeProps<'div'>(groupLabelProps, props),
  })
}

export interface SidebarGroupActionProps extends useRender.ComponentProps<'button'> {
  /**
   * Replaces the default <button>, e.g. with a menu trigger. Custom components must forward
   * the supplied props, children, and ref.
   */
  render?: useRender.ComponentProps<'button'>['render']
}

const groupActionProps = { className: styles.groupAction, 'data-slot': 'sidebar-group-action' }

/**
 * A small icon button at the inline end of the group label, hidden while collapsed to icons.
 * Give it an aria-label and mark its icon with data-icon.
 */
export function SidebarGroupAction({ render, ...props }: SidebarGroupActionProps) {
  return useRender({
    defaultTagName: 'button',
    render,
    props: mergeProps<'button'>(render ? groupActionProps : nativeButton(groupActionProps), props),
  })
}

export type SidebarGroupContentProps = ComponentPropsWithRef<'div'>

export function SidebarGroupContent({ className, ...props }: SidebarGroupContentProps) {
  return (
    <div
      data-slot="sidebar-group-content"
      {...props}
      className={cx(styles.groupContent, className)}
    />
  )
}

export type SidebarMenuProps = ComponentPropsWithRef<'ul'>

/** A list of menu items without bullets. */
export function SidebarMenu({ className, ...props }: SidebarMenuProps) {
  return <ul data-slot="sidebar-menu" {...props} className={cx(styles.menu, className)} />
}

export type SidebarMenuItemProps = ComponentPropsWithRef<'li'>

/** Positions a menu button's action and badge. */
export function SidebarMenuItem({ className, ...props }: SidebarMenuItemProps) {
  return <li data-slot="sidebar-menu-item" {...props} className={cx(styles.menuItem, className)} />
}

export type SidebarMenuButtonVariant = 'default' | 'outline'
export type SidebarMenuButtonSize = 'sm' | 'md' | 'lg'

/** Passed to render callbacks; useRender also reflects it as data-active, data-variant, and data-size. */
export type SidebarMenuButtonState = {
  active: boolean
  variant: SidebarMenuButtonVariant
  size: SidebarMenuButtonSize
}

export interface SidebarMenuButtonProps extends useRender.ComponentProps<
  'button',
  SidebarMenuButtonState
> {
  /**
   * Marks the current item with a fill and medium weight. Set aria-current="page" on links
   * to the current page as well.
   * @default false
   */
  isActive?: boolean
  /** @default 'default' */
  variant?: SidebarMenuButtonVariant
  /** @default 'md' */
  size?: SidebarMenuButtonSize
  /**
   * Shown beside the button only while the sidebar is collapsed to icons on desktop.
   * A string becomes the content; an object goes to TooltipContent.
   */
  tooltip?: string | TooltipContentProps
  /**
   * Replaces the default <button>, e.g. with a link or router link. Accepts an element or a
   * callback receiving prepared props and { active, variant, size }.
   * @example <SidebarMenuButton render={<a href="/transports" />}>Transports</SidebarMenuButton>
   */
  render?: useRender.ComponentProps<'button', SidebarMenuButtonState>['render']
}

const menuButtonProps = { className: styles.menuButton, 'data-slot': 'sidebar-menu-button' }

/**
 * A row in a sidebar menu. Mark its icon with data-icon; a last <span> child truncates.
 * Collapsed to icons, it shrinks to a square that shows only the icon.
 */
export function SidebarMenuButton({
  isActive = false,
  variant = 'default',
  size = 'md',
  tooltip,
  render,
  ...props
}: SidebarMenuButtonProps) {
  const { isMobile, state } = useSidebarContext()
  const sidebarSide = useContext(SidebarSideContext)
  const tooltipProps = typeof tooltip === 'string' ? { children: tooltip } : tooltip

  const button = useRender({
    defaultTagName: 'button',
    // With a tooltip, the trigger renders the caller's element; callbacks keep this state.
    // The trigger reads disabled as "no tooltip" and keeps it off the element, so the
    // element gets it back here.
    render: tooltipProps
      ? (triggerProps, buttonState) => (
          <TooltipTrigger
            {...triggerProps}
            render={
              typeof render === 'function'
                ? (renderProps) => {
                    const elementProps: ComponentPropsWithRef<'button'> = {
                      ...renderProps,
                      disabled: props.disabled,
                    }
                    return render(elementProps, buttonState)
                  }
                : (render ?? <button disabled={props.disabled} />)
            }
          />
        )
      : render,
    state: { active: isActive, variant, size },
    props: mergeProps<'button'>(render ? menuButtonProps : nativeButton(menuButtonProps), props),
  })

  if (!tooltipProps) return button

  return (
    <Tooltip disabled={state !== 'collapsed' || isMobile}>
      {button}
      <TooltipContent side={sidebarSide === 'right' ? 'left' : 'right'} {...tooltipProps} />
    </Tooltip>
  )
}

export interface SidebarMenuActionProps extends useRender.ComponentProps<'button'> {
  /**
   * On desktop pointer devices, hides the action until its item is hovered or focused,
   * or its menu is open.
   * @default false
   */
  showOnHover?: boolean
  /**
   * Replaces the default <button>, e.g. with a menu trigger. Custom components must forward
   * the supplied props, children, and ref.
   */
  render?: useRender.ComponentProps<'button'>['render']
}

const menuActionProps = { className: styles.menuAction, 'data-slot': 'sidebar-menu-action' }

/**
 * A small icon button at the inline end of a menu item, hidden while collapsed to icons.
 * Give it an aria-label and mark its icon with data-icon.
 */
export function SidebarMenuAction({
  showOnHover = false,
  render,
  ...props
}: SidebarMenuActionProps) {
  const defaultProps = {
    ...(render ? menuActionProps : nativeButton(menuActionProps)),
    'data-show-on-hover': showOnHover ? '' : undefined,
  }

  return useRender({
    defaultTagName: 'button',
    render,
    props: mergeProps<'button'>(defaultProps, props),
  })
}

export type SidebarMenuBadgeProps = ComponentPropsWithRef<'div'>

/**
 * A count or short status at the inline end of a menu item, hidden while collapsed to icons.
 * It is plain text after the button; name the count in the button too if it matters.
 */
export function SidebarMenuBadge({ className, ...props }: SidebarMenuBadgeProps) {
  return (
    <div data-slot="sidebar-menu-badge" {...props} className={cx(styles.menuBadge, className)} />
  )
}

export interface SidebarMenuSkeletonProps extends ComponentPropsWithRef<'div'> {
  /**
   * Adds an icon placeholder before the text.
   * @default false
   */
  showIcon?: boolean
}

/**
 * A loading placeholder the size of a menu button. Its text width varies between 50% and 90%,
 * derived from the component's id so it stays stable. Set aria-busy on the loading group.
 */
export function SidebarMenuSkeleton({
  showIcon = false,
  className,
  ...props
}: SidebarMenuSkeletonProps) {
  const width = skeletonWidth(useId())

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      {...props}
      className={cx(partStyles.menuSkeleton, className)}
    >
      {showIcon && (
        <Skeleton data-slot="sidebar-menu-skeleton-icon" className={partStyles.menuSkeletonIcon} />
      )}
      <Skeleton
        data-slot="sidebar-menu-skeleton-text"
        className={partStyles.menuSkeletonText}
        style={{ maxInlineSize: width }}
      />
    </div>
  )
}

export type SidebarMenuSubProps = ComponentPropsWithRef<'ul'>

/** A nested list under a menu item, drawn with a guide line; hidden while collapsed to icons. */
export function SidebarMenuSub({ className, ...props }: SidebarMenuSubProps) {
  return <ul data-slot="sidebar-menu-sub" {...props} className={cx(styles.menuSub, className)} />
}

export type SidebarMenuSubItemProps = ComponentPropsWithRef<'li'>

export function SidebarMenuSubItem({ className, ...props }: SidebarMenuSubItemProps) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      {...props}
      className={cx(styles.menuSubItem, className)}
    />
  )
}

export type SidebarMenuSubButtonSize = 'sm' | 'md'

/** Passed to render callbacks; useRender also reflects it as data-active and data-size. */
export type SidebarMenuSubButtonState = {
  active: boolean
  size: SidebarMenuSubButtonSize
}

export interface SidebarMenuSubButtonProps extends useRender.ComponentProps<
  'a',
  SidebarMenuSubButtonState
> {
  /**
   * Marks the current item. Set aria-current="page" on a link to the current page as well.
   * @default false
   */
  isActive?: boolean
  /** @default 'md' */
  size?: SidebarMenuSubButtonSize
  /**
   * Replaces the default <a>, e.g. with a router link. Accepts an element or a callback
   * receiving prepared props and { active, size }.
   */
  render?: useRender.ComponentProps<'a', SidebarMenuSubButtonState>['render']
}

const menuSubButtonProps = {
  className: styles.menuSubButton,
  'data-slot': 'sidebar-menu-sub-button',
}

/** A link in a nested menu. Mark its icon with data-icon; a last <span> child truncates. */
export function SidebarMenuSubButton({
  isActive = false,
  size = 'md',
  render,
  ...props
}: SidebarMenuSubButtonProps) {
  return useRender({
    defaultTagName: 'a',
    render,
    state: { active: isActive, size },
    props: mergeProps<'a'>(menuSubButtonProps, props),
  })
}

/** type="button" is only valid on a native button, so it is added only without a render prop. */
function nativeButton<Props extends object>(props: Props) {
  return { ...props, type: 'button' as const }
}

/** A stable width between 50% and 90% from an FNV-1a hash of the id, instead of Math.random. */
function skeletonWidth(id: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < id.length; index++) {
    hash = Math.imul(hash ^ id.charCodeAt(index), 0x01000193)
  }
  return `${50 + ((hash >>> 0) % 41)}%`
}
