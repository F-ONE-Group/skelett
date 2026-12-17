import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { Button } from '../button'
import { ChevronLeftIcon, ChevronRightIcon } from '../Icons'
import styles from './PaperViewer.module.css'

export interface PaperViewerPage {
  /** The page as an image the browser shows. */
  src: string
  /** Its size in pixels, so the page holds its place before the image has come. */
  width: number
  height: number
}

/** A place on a page, as shares of its width and height from its top left, each from 0 to 1. */
export interface PaperViewerRegion {
  x: number
  y: number
  width: number
  height: number
}

export interface PaperViewerMark {
  /** The page it is on, from 1. */
  page: number
  /** Where on the page it is. Without one, the page is shown and `label` says where. */
  region?: PaperViewerRegion
  /** What was read there and where, in words: "Gross mass, box 35". */
  label: ReactNode
}

export interface PaperViewerProps extends Omit<ComponentPropsWithRef<'figure'>, 'title'> {
  /** The paper's name, such as its file's. */
  title: ReactNode
  pages: PaperViewerPage[]
  /** The page shown, from 1. */
  page: number
  onPageChange: (page: number) => void
  /** Where a value was read: the page it is on is the one to show. */
  mark?: PaperViewerMark
}

/**
 * A page of a paper, as wide as it is given, with the place a value was read on it marked: what
 * a member looks at to see whether the value was read right. The app turns its pages, and shows
 * the marked one by setting `page` to the mark's. The page scales with its width, so it fits a
 * phone; the member zooms it as any image.
 */
export function PaperViewer({
  title,
  pages,
  page,
  onPageChange,
  mark,
  className,
  ...props
}: PaperViewerProps) {
  const shown = pages[page - 1]
  const marked = mark !== undefined && mark.page === page
  return (
    <figure data-slot="paper-viewer" {...props} className={cx(styles.root, className)}>
      <figcaption className={styles.bar}>
        <span className={styles.title}>{title}</span>
        {pages.length > 1 && (
          <span className={styles.pager}>
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              intent="neutral"
              aria-label="Previous page"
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
              aria-label="Next page"
              disabled={page >= pages.length}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRightIcon />
            </Button>
          </span>
        )}
      </figcaption>
      {mark && (
        <p className={styles.where} data-elsewhere={!marked || undefined}>
          {mark.label}
          {!marked && (
            <>
              {' · '}
              <Button size="sm" variant="ghost" onClick={() => onPageChange(mark.page)}>
                Show page {mark.page}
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
            alt={`Page ${page} of ${pages.length}`}
            className={styles.image}
          />
          {marked && mark.region && (
            <span
              aria-hidden="true"
              className={styles.mark}
              style={{
                insetInlineStart: `${mark.region.x * 100}%`,
                insetBlockStart: `${mark.region.y * 100}%`,
                inlineSize: `${mark.region.width * 100}%`,
                blockSize: `${mark.region.height * 100}%`,
              }}
            />
          )}
        </div>
      )}
    </figure>
  )
}
