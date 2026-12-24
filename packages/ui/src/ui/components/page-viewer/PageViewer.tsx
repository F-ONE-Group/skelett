import { use } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { Button } from '../button'
import { ChevronLeftIcon, ChevronRightIcon } from '../Icons'
import { ComponentMessagesContext } from '../messages'
import styles from './PageViewer.module.css'

export interface PageViewerPage {
  /** The page as an image the browser shows. */
  src: string
  /** Its size in pixels, so the page holds its place before the image has come. */
  width: number
  height: number
}

/** A place on a page, as shares of its width and height from its top left, each from 0 to 1. */
export interface PageViewerRegion {
  x: number
  y: number
  width: number
  height: number
}

export interface PageViewerHighlight {
  /** The page it is on, from 1. */
  page: number
  /** Where on the page it is. Without one, the page is shown and `label` says where. */
  region?: PageViewerRegion
  /** What the area is and where, in words: "Gross mass, box 35". */
  label: ReactNode
}

export interface PageViewerProps extends Omit<ComponentPropsWithRef<'figure'>, 'title'> {
  /** The document's name, such as its file's. */
  title: ReactNode
  pages: PageViewerPage[]
  /** The page shown, from 1 to the number of pages. */
  page: number
  onPageChange: (page: number) => void
  /** An area to point out, with a caption that says what and where. */
  highlight?: PageViewerHighlight
}

/**
 * The pages of a document, one at a time, as wide as it is given, with an area of a page
 * highlighted and a caption that says what and where. The app turns its pages, and shows the
 * highlighted one by setting `page` to the highlight's. The page scales with its width, so it fits
 * a phone; it zooms as any image.
 */
export function PageViewer({
  title,
  pages,
  page,
  onPageChange,
  highlight,
  className,
  ...props
}: PageViewerProps) {
  const messages = use(ComponentMessagesContext).pageViewer
  const shown = pages[page - 1]
  const onPage = highlight !== undefined && highlight.page === page
  return (
    <figure data-slot="page-viewer" {...props} className={cx(styles.root, className)}>
      <figcaption className={styles.bar}>
        <span className={styles.title}>{title}</span>
        {pages.length > 1 && (
          <span className={styles.pager}>
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              intent="neutral"
              aria-label={messages.previousPage}
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeftIcon />
            </Button>
            <span className={styles.count}>
              {page} / {pages.length}
            </span>
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              intent="neutral"
              aria-label={messages.nextPage}
              disabled={page >= pages.length}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRightIcon />
            </Button>
          </span>
        )}
      </figcaption>
      {highlight && (
        <p className={styles.where} data-elsewhere={!onPage || undefined}>
          {highlight.label}
          {!onPage && (
            <>
              {' · '}
              <Button size="sm" variant="ghost" onClick={() => onPageChange(highlight.page)}>
                {messages.showPage(highlight.page)}
              </Button>
            </>
          )}
        </p>
      )}
      {shown && (
        <div className={styles.page}>
          <img
            src={shown.src}
            width={shown.width}
            height={shown.height}
            alt={messages.page(page, pages.length)}
            className={styles.image}
          />
          {onPage && highlight.region && (
            <span
              aria-hidden="true"
              className={styles.highlight}
              style={{
                insetInlineStart: `${highlight.region.x * 100}%`,
                insetBlockStart: `${highlight.region.y * 100}%`,
                inlineSize: `${highlight.region.width * 100}%`,
                blockSize: `${highlight.region.height * 100}%`,
              }}
            />
          )}
        </div>
      )}
    </figure>
  )
}
