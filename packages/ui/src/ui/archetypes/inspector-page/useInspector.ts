import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithRef } from 'react'
import { revealEvent } from '../../utils/reveal'

/** The two sides of an inspector, which a narrow place shows one at a time. */
export type InspectorView = 'fields' | 'source'

export interface InspectorOptions {
  /** The side shown where only one fits. Omit it to let the inspector keep it itself. */
  view?: InspectorView
  /** Uncontrolled: the side shown first where only one fits. @default 'fields' */
  defaultView?: InspectorView
  onViewChange?: (view: InspectorView) => void
}

export interface Inspector {
  /** The side shown where only one fits. */
  view: InspectorView
  /** Shows a side, which changes nothing where both are in sight. */
  show: (view: InspectorView) => void
  /** For the element around it all. Its data-view is the side shown, for the app's CSS. */
  rootProps: ComponentPropsWithRef<'div'> & { 'data-view': InspectorView }
  /** For the element that holds the sides' names, which the app names by an aria-label. */
  tabListProps: ComponentPropsWithRef<'div'>
  /** For each side's name, a button: it names the side to a screen reader too. */
  tabProps: Record<InspectorView, ComponentPropsWithRef<'button'>>
  /** For each side. */
  sideProps: Record<InspectorView, ComponentPropsWithRef<'div'>>
}

/**
 * Fields checked against where they came from, without a layout: the fields on one side, their
 * source on the other, such as a PageViewer. The app arranges the two and spreads these props
 * on them; where both do not fit it shows one at a time, picked by name. Both stay as they were
 * left: the fields keep their draft, the source its place, and coming back to the fields gives
 * the focus back to the field that was being checked. An app shows a value's source by pointing
 * the source at it and showing 'source'. A field on the side out of sight that has to be shown,
 * such as one a refused save points to, brings its side into sight first (see focusField).
 *
 * The app keeps both sides mounted and laid out, and hides the one out of sight with
 * `visibility: hidden`, by which this tells whether one side shows or both. What shows it again
 * is `visibility: inherit`.
 */
export function useInspector({
  view,
  defaultView = 'fields',
  onViewChange,
}: InspectorOptions = {}): Inspector {
  const [own, setOwn] = useState(defaultView)
  const shown = view ?? own
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const fields = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLDivElement>(null)
  // The field that last had the focus, and where the page was scrolled to on each side.
  const lastField = useRef<HTMLElement | null>(null)
  const places = useRef<Record<InspectorView, number>>({ fields: 0, source: 0 })
  const at = useRef(shown)
  // The side was changed from its name by an arrow key: the focus then stays on the names.
  const byArrow = useRef(false)

  // Where the page is scrolled to is the place of the side in sight, kept as it moves.
  useEffect(() => {
    const page = root.current && scrollerOf(root.current)
    if (!page) return
    const keep = () => {
      places.current[at.current] = page.scrollTop
    }
    page.addEventListener('scroll', keep, { passive: true })
    return () => page.removeEventListener('scroll', keep)
  }, [])

  // Before the browser lays out the side that came into sight, so its place is not lost to it.
  useLayoutEffect(() => {
    if (shown === at.current) return
    at.current = shown
    const fromNames = byArrow.current
    byArrow.current = false
    const page = root.current && scrollerOf(root.current)
    const other = (shown === 'fields' ? source : fields).current
    // Where both sides are in sight, nothing was hidden, and nothing is put back.
    if (!other || getComputedStyle(other).visibility !== 'hidden') {
      if (page) places.current[shown] = page.scrollTop
      return
    }
    page?.scrollTo({ top: places.current[shown] })
    if (shown === 'fields' && !fromNames && lastField.current?.isConnected)
      lastField.current.focus({ preventScroll: true })
  }, [shown])

  const show = (next: InspectorView) => {
    if (next === shown) return
    setOwn(next)
    onViewChange?.(next)
  }

  // Something on the side out of sight asks to be seen: show its side, and say so by cancelling
  // the event.
  useEffect(() => {
    const element = root.current
    if (!element) return
    const onReveal = (event: Event) => {
      const asking = event.target as Node
      const side = ([fields, source] as const).find((pane) => pane.current?.contains(asking))
      if (!side?.current || getComputedStyle(side.current).visibility !== 'hidden') return
      event.preventDefault()
      show(side === fields ? 'fields' : 'source')
    }
    element.addEventListener(revealEvent, onReveal)
    return () => element.removeEventListener(revealEvent, onReveal)
  })

  const tab = (key: InspectorView): ComponentPropsWithRef<'button'> & { 'data-view': string } => ({
    type: 'button',
    role: 'tab',
    id: `${id}-${key}-tab`,
    'data-view': key,
    'aria-selected': shown === key,
    'aria-controls': `${id}-${key}`,
    tabIndex: shown === key ? 0 : -1,
    onClick: () => show(key),
  })
  return {
    view: shown,
    show,
    rootProps: { ref: root, 'data-view': shown },
    tabListProps: {
      role: 'tablist',
      onKeyDown: (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const next = shown === 'fields' ? 'source' : 'fields'
        byArrow.current = true
        show(next)
        event.currentTarget.querySelector<HTMLElement>(`[data-view="${next}"]`)?.focus()
      },
    },
    tabProps: { fields: tab('fields'), source: tab('source') },
    sideProps: {
      fields: {
        ref: fields,
        id: `${id}-fields`,
        role: 'group',
        'aria-labelledby': `${id}-fields-tab`,
        onFocusCapture: (event) => {
          lastField.current = event.target as HTMLElement
        },
      },
      source: {
        ref: source,
        id: `${id}-source`,
        role: 'group',
        'aria-labelledby': `${id}-source-tab`,
      },
    },
  }
}

/** What scrolls the element's page: its nearest ancestor that scrolls up and down. */
function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let at = element.parentElement; at; at = at.parentElement) {
    const overflow = getComputedStyle(at).overflowY
    if (overflow === 'auto' || overflow === 'scroll') return at
  }
  return null
}
