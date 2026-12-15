import { createContext, useContext } from 'react'
import type { RefObject } from 'react'

export type SidebarState = 'expanded' | 'collapsed'

/** What useSidebar returns: the provider's state and the actions that change it. */
export interface SidebarContextValue {
  /** The desktop state; desktop sidebars reflect it as data-state. */
  state: SidebarState
  /** Whether the desktop sidebar is expanded. */
  open: boolean
  /** Requests a desktop state; calls onOpenChange and updates uncontrolled providers. */
  setOpen: (open: boolean) => void
  /** Whether the mobile sheet is open. */
  openMobile: boolean
  setOpenMobile: (open: boolean) => void
  /** Whether the viewport is narrower than --viewport-md, where sidebars become sheets. */
  isMobile: boolean
  /** Toggles the mobile sheet on mobile and the desktop sidebar otherwise. */
  toggleSidebar: () => void
}

/** Internal: the provider's wrapper also hosts the mobile sheet's portal. */
export interface SidebarContextInternal extends SidebarContextValue {
  portalContainer: RefObject<HTMLDivElement | null>
}

export const SidebarContext = createContext<SidebarContextInternal | null>(null)

/** Internal: the physical edge of the nearest Sidebar, so tooltips open away from it. */
export const SidebarSideContext = createContext<'left' | 'right'>('left')

export function useSidebarContext(): SidebarContextInternal {
  const context = useContext(SidebarContext)

  if (context === null) {
    throw new Error('useSidebar must be used inside SidebarProvider.')
  }

  return context
}

/** Reads the nearest SidebarProvider's state and actions; throws outside one. */
export function useSidebar(): SidebarContextValue {
  return useSidebarContext()
}
