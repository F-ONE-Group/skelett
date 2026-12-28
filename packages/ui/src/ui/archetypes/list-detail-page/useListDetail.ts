import { useEffect, useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'

export interface ListDetail {
  /** For the element that holds the list. */
  listProps: { ref: RefObject<HTMLDivElement | null>; tabIndex: -1 }
  /** For the element that holds the open record, which is there while one is open. */
  detailProps: { ref: RefObject<HTMLElement | null>; tabIndex: -1 }
  /** For the element in it that scrolls the record. */
  scrollerProps: { ref: RefObject<HTMLDivElement | null> }
}

/**
 * Working through records one by one, a list and the record opened from it, without a layout:
 * the app arranges the two and spreads these props on them, and this keeps the focus and the
 * place. A record opens at its top whatever the one before it was scrolled to, and closing it
 * gives the focus back to its own row. A record reached without its row, as by Next, has its row
 * found by the list's mark on it: aria-current on the row's link or button, or on the row that
 * holds one.
 *
 * It takes the open record's key, such as its id, and nothing while none is open. Where the
 * record stands in place of the list, as on a phone, the app keeps the list mounted and laid
 * out and hides it with `visibility: hidden`: the list then keeps what it was narrowed by and
 * where it was scrolled to, and the focus goes to the record. What shows it again is
 * `visibility: inherit`.
 *
 * @example
 * const { listProps, detailProps, scrollerProps } = useListDetail(note?.id)
 */
export function useListDetail(openKey: string | number | null | undefined): ListDetail {
  const open = openKey !== null && openKey !== undefined
  const list = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  // What had the focus in the list when the record opened: the row that opened it.
  const opener = useRef<HTMLElement | null>(null)
  const wasOpen = useRef(open)
  const shownKey = useRef(openKey)
  // Another record took the open one's place: it starts at its top, and its row is the one to
  // go back to. Before the browser paints it, so it is not seen where the last one was left.
  useLayoutEffect(() => {
    if (openKey === shownKey.current) return
    shownKey.current = openKey
    // Opening and closing are the effect's below.
    if (!open || !wasOpen.current) return
    if (scroller.current) scroller.current.scrollTop = 0
    const active = document.activeElement
    opener.current =
      active instanceof HTMLElement && list.current?.contains(active)
        ? active
        : ((list.current && markedRow(list.current)) ?? opener.current)
  }, [openKey, open])
  useEffect(() => {
    if (open === wasOpen.current) return
    wasOpen.current = open
    if (open) {
      const active = document.activeElement
      opener.current =
        active instanceof HTMLElement && list.current?.contains(active) ? active : null
      // Where the record took the list's place, the focus goes with it.
      if (list.current && getComputedStyle(list.current).visibility === 'hidden')
        detail.current?.focus({ preventScroll: true })
      return
    }
    const back = opener.current?.isConnected ? opener.current : list.current
    opener.current = null
    // Only where the focus was in the record, or lost with it: a click elsewhere keeps its own.
    const active = document.activeElement
    if (!active || active === document.body || detail.current?.contains(active))
      back?.focus({ preventScroll: true })
  }, [open])
  return {
    listProps: { ref: list, tabIndex: -1 },
    detailProps: { ref: detail, tabIndex: -1 },
    scrollerProps: { ref: scroller },
  }
}

/** What takes the focus in the row the list marks as the open record's, if it marks one. */
function markedRow(list: HTMLElement): HTMLElement | null {
  const focusable = 'a[href], button, [tabindex]'
  const marked = list.querySelector<HTMLElement>('[aria-current]:not([aria-current="false"])')
  if (!marked) return null
  return marked.matches(focusable) ? marked : marked.querySelector<HTMLElement>(focusable)
}
