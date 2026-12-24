import { use, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef, KeyboardEvent, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { revealEvent } from '../../utils/reveal'
import { LayoutMessagesContext } from '../messages'
import styles from './Inspector.module.css'

/** The two sides of an Inspector, which a narrow place shows one at a time. */
export type InspectorView = 'fields' | 'source'

export interface InspectorProps extends ComponentPropsWithoutRef<'div'> {
  /**
   * What the fields are checked against: a PageViewer of a document, the text of a letter. The
   * app says where in it to look, such as by the viewer's highlight.
   */
  source: ReactNode
  /** Names the source's side, in a word: "Document". */
  sourceLabel: string
  /** Names the fields' side. @default the messages' inspector.fields: 'Fields' */
  fieldsLabel?: string
  /** The side shown where only one fits. Omit it to let the inspector keep it itself. */
  view?: InspectorView
  /** Uncontrolled: the side shown first where only one fits. @default 'fields' */
  defaultView?: InspectorView
  onViewChange?: (view: InspectorView) => void
  /**
   * Takes the height its place gives it, and each side scrolls by itself: for a page that is
   * the inspector, as InspectorPage's. Without it, the inspector is as tall as its content,
   * and the source stays in sight beside the fields while the page scrolls.
   */
  fill?: boolean
  /** The fields: Panels, one under the other. */
  children?: ReactNode
}

/**
 * Fields checked against where they came from: the fields on one side, their source on the
 * other. Where both fit, they stand beside each other. Where they do not, as in a narrow pane,
 * one is shown at a time, picked by name. Both stay as they were left: the fields keep their
 * draft, the source its place, and coming back to the fields gives the focus back to the
 * field that was being checked. An app shows a value's source by pointing the source at it
 * and setting view to 'source', which changes nothing where both are in sight. A field on the
 * side out of sight that has to be shown, such as one a refused save points to, brings its
 * side into sight first (see focusField).
 */
export function Inspector({
  source,
  sourceLabel,
  fieldsLabel,
  view,
  defaultView = 'fields',
  onViewChange,
  fill,
  className,
  children,
  ...props
}: InspectorProps) {
  const messages = use(LayoutMessagesContext).inspector
  const fieldsName = fieldsLabel ?? messages.fields
  const [own, setOwn] = useState(defaultView)
  const shown = view ?? own
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const fields = useRef<HTMLDivElement>(null)
  const sourcePane = useRef<HTMLDivElement>(null)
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
    const other = (shown === 'fields' ? sourcePane : fields).current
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
      const side = ([fields, sourcePane] as const).find((pane) => pane.current?.contains(asking))
      if (!side?.current || getComputedStyle(side.current).visibility !== 'hidden') return
      event.preventDefault()
      show(side === fields ? 'fields' : 'source')
    }
    element.addEventListener(revealEvent, onReveal)
    return () => element.removeEventListener(revealEvent, onReveal)
  })

  const views: { key: InspectorView; label: string }[] = [
    { key: 'fields', label: fieldsName },
    { key: 'source', label: sourceLabel },
  ]
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next = shown === 'fields' ? 'source' : 'fields'
    byArrow.current = true
    show(next)
    event.currentTarget.querySelector<HTMLElement>(`[data-view="${next}"]`)?.focus()
  }

  return (
    <div
      ref={root}
      data-slot="inspector"
      data-view={shown}
      data-fill={fill || undefined}
      {...props}
      className={cx(styles.root, className)}
    >
      <div
        role="tablist"
        aria-label={messages.views}
        className={styles.views}
        onKeyDown={onKeyDown}
      >
        {views.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${id}-${key}-tab`}
            data-view={key}
            aria-selected={shown === key}
            aria-controls={`${id}-${key}`}
            tabIndex={shown === key ? 0 : -1}
            className={styles.view}
            onClick={() => show(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.sides}>
        <div
          ref={fields}
          id={`${id}-fields`}
          role="group"
          aria-label={fieldsName}
          className={styles.fields}
          onFocusCapture={(event) => {
            lastField.current = event.target as HTMLElement
          }}
        >
          {children}
        </div>
        <div
          ref={sourcePane}
          id={`${id}-source`}
          role="group"
          aria-label={sourceLabel}
          className={styles.source}
        >
          {source}
        </div>
      </div>
    </div>
  )
}

/** What scrolls the element's page: its nearest ancestor that scrolls up and down. */
function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let at = element.parentElement; at; at = at.parentElement) {
    const overflow = getComputedStyle(at).overflowY
    if (overflow === 'auto' || overflow === 'scroll') return at
  }
  return null
}
