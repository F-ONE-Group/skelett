import { use, useEffect, useLayoutEffect, useRef } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { headingLine } from '../../utils/headingLine'
import { LevelContext } from '../level'
import { LayoutMessagesContext } from '../messages'
import { PageHeader } from '../page-header'
import styles from './ListDetailPage.module.css'

export interface ListDetailPageProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  /** What the page lists, as its heading. */
  title: ReactNode
  /** Where the list is, before its name: links to the pages above it. */
  trail?: ReactNode
  /** How the list stands, beside its name: Badges. */
  status?: ReactNode
  /** What is done from the list, such as adding a row. */
  actions?: ReactNode
  /** What has to be read before the list, across the page: a Notice. */
  notice?: ReactNode
  /**
   * The open record: its panels, one under the other. Nothing while no record is open, and
   * nothing again once the open one is gone from the list: the page then shows the list, and
   * opens no other record in its place.
   */
  detail?: ReactNode
  /**
   * Tells the open record from the others, such as its id. With it, a record opens at its top
   * whatever the one before it was scrolled to, and closing gives the focus back to its own
   * row, not to the row of the record that was opened first. A record reached without its row,
   * as by Next, has its row found by the list's mark on it: aria-current on the row's link or
   * button, or on the row that holds one.
   */
  detailKey?: string | number
  /** Names the open record over it, such as its name or subject. */
  detailTitle?: ReactNode
  /**
   * What is done with the open record, at the end of its heading: going on to the next one,
   * opening it on a page of its own.
   */
  detailActions?: ReactNode
  /** Closes the open record: Back where it stands in place of the list, Close where beside it. */
  onClose: () => void
  /** The list, which scrolls inside itself: a DataGrid. It stays as it is while records open. */
  children?: ReactNode
}

/**
 * The page for working through records one by one: the list, and the record opened from it.
 * Where both fit, the record stands beside the list and each scrolls by itself, so the next
 * record is one click away. Where they do not, as on a phone or in a narrow pane, the record
 * stands in place of the list, with Back over it. The list is never taken away: it keeps what
 * it was narrowed and sorted by and where it was scrolled to, and closing the record gives the
 * focus back to the row that opened it. The app says which record is open, by its key and not
 * by its place, so sorting or reading the list again keeps it open; it says the key here too,
 * as detailKey, so the page knows when another record takes the open one's place.
 */
export function ListDetailPage({
  title,
  trail,
  status,
  actions,
  notice,
  detail,
  detailKey,
  detailTitle,
  detailActions,
  onClose,
  className,
  children,
  ...props
}: ListDetailPageProps) {
  const messages = use(LayoutMessagesContext).listDetailPage
  const open = detail !== undefined && detail !== null && detail !== false
  const list = useRef<HTMLDivElement>(null)
  const pane = useRef<HTMLElement>(null)
  const record = useRef<HTMLDivElement>(null)
  const level = use(LevelContext)
  const Heading = `h${Math.min(level, 6)}` as 'h2'
  // What had the focus in the list when the record opened: the row that opened it.
  const opener = useRef<HTMLElement | null>(null)
  const wasOpen = useRef(open)
  const shownKey = useRef(detailKey)
  // Another record took the open one's place: it starts at its top, and its row is the one to
  // go back to. Before the browser paints it, so it is not seen where the last one was left.
  useLayoutEffect(() => {
    if (detailKey === shownKey.current) return
    shownKey.current = detailKey
    // Opening and closing are the effect's below.
    if (!open || !wasOpen.current) return
    if (record.current) record.current.scrollTop = 0
    const active = document.activeElement
    opener.current =
      active instanceof HTMLElement && list.current?.contains(active)
        ? active
        : ((list.current && markedRow(list.current)) ?? opener.current)
  }, [detailKey, open])
  useEffect(() => {
    if (open === wasOpen.current) return
    wasOpen.current = open
    if (open) {
      const active = document.activeElement
      opener.current =
        active instanceof HTMLElement && list.current?.contains(active) ? active : null
      // Where the record took the list's place, the focus goes with it.
      if (list.current && getComputedStyle(list.current).visibility === 'hidden')
        pane.current?.focus({ preventScroll: true })
      return
    }
    const back = opener.current?.isConnected ? opener.current : list.current
    opener.current = null
    // Only where the focus was in the record, or lost with it: a click elsewhere keeps its own.
    const active = document.activeElement
    if (!active || active === document.body || pane.current?.contains(active))
      back?.focus({ preventScroll: true })
  }, [open])

  return (
    <div
      data-slot="list-detail-page"
      data-open={open || undefined}
      {...props}
      className={cx(styles.root, className)}
    >
      <PageHeader title={title} status={status} actions={actions}>
        {trail}
      </PageHeader>
      {notice && <div className={styles.notice}>{notice}</div>}
      <div className={styles.body}>
        <div ref={list} tabIndex={-1} className={styles.list}>
          {children}
        </div>
        {open && (
          <section
            ref={pane}
            tabIndex={-1}
            aria-label={messages.openRecord}
            className={styles.detail}
          >
            <div {...headingLine} className={styles.bar}>
              <button type="button" className={styles.back} onClick={onClose}>
                <BackArrow />
                {messages.back}
              </button>
              {detailTitle && <Heading className={styles.detailTitle}>{detailTitle}</Heading>}
              {detailActions && <div className={styles.detailActions}>{detailActions}</div>}
              <button
                type="button"
                aria-label={messages.close}
                className={styles.close}
                onClick={onClose}
              >
                <Cross />
              </button>
            </div>
            {/* Under the record's name, its panels' titles are a level down. */}
            <LevelContext value={detailTitle ? level + 1 : level}>
              <div ref={record} className={styles.record}>
                {detail}
              </div>
            </LevelContext>
          </section>
        )}
      </div>
    </div>
  )
}

/** What takes the focus in the row the list marks as the open record's, if it marks one. */
function markedRow(list: HTMLElement): HTMLElement | null {
  const focusable = 'a[href], button, [tabindex]'
  const marked = list.querySelector<HTMLElement>('[aria-current]:not([aria-current="false"])')
  if (!marked) return null
  return marked.matches(focusable) ? marked : marked.querySelector<HTMLElement>(focusable)
}

// Layouts import no components, so the page draws its two marks itself, on Lucide's grid.

const mark = {
  viewBox: '0 0 24 24',
  width: '1em',
  height: '1em',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
} as const

const BackArrow = () => (
  <svg {...mark}>
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
)

const Cross = () => (
  <svg {...mark}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
)
