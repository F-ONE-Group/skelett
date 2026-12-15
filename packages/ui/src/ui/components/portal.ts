import { createContext, use } from 'react'

/**
 * The element popups mount in, instead of the document's body: set by a frame that shows one of
 * several pages at a time, such as a workspace's pane, so that what a page floats above itself
 * (its dialogs, sheets, menus and tooltips) stays inside its frame and is hidden with it.
 * null while the frame's element is not there yet, which holds a popup back until it is.
 */
export const PortalContainerContext = createContext<HTMLElement | null | undefined>(undefined)

/** Where a popup's portal mounts: pass it to the Base UI Portal as its container. */
export function usePortalContainer(): HTMLElement | null | undefined {
  return use(PortalContainerContext)
}
