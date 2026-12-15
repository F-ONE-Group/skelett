import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area'
import { mergeClassName } from '../../utils/classNames'
import styles from './ScrollArea.module.css'

export type ScrollAreaProps = BaseScrollArea.Root.Props

/**
 * A native scroll container with overlay scrollbars that appear on hover and while scrolling.
 * Size the root through className or style; children render inside the focusable viewport.
 * A vertical ScrollBar is built in; add <ScrollBar orientation="horizontal" /> as a child for
 * sideways overflow.
 */
export function ScrollArea({ className, children, ...props }: ScrollAreaProps) {
  return (
    <BaseScrollArea.Root
      {...props}
      data-slot="scroll-area"
      className={mergeClassName(styles.root, className)}
    >
      <BaseScrollArea.Viewport data-slot="scroll-area-viewport" className={styles.viewport}>
        {/* Content reports size changes, so the thumbs follow content that grows or shrinks. */}
        <BaseScrollArea.Content data-slot="scroll-area-content">{children}</BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      <ScrollBar />
      <BaseScrollArea.Corner data-slot="scroll-area-corner" />
    </BaseScrollArea.Root>
  )
}

export interface ScrollBarProps extends BaseScrollArea.Scrollbar.Props {
  /**
   * The axis this scrollbar controls. It renders only while that axis overflows,
   * unless keepMounted is set.
   * @default 'vertical'
   */
  orientation?: BaseScrollArea.Scrollbar.Props['orientation']
}

/** A scrollbar with its thumb. Place it anywhere inside a ScrollArea. */
export function ScrollBar({ orientation = 'vertical', className, ...props }: ScrollBarProps) {
  return (
    <BaseScrollArea.Scrollbar
      {...props}
      orientation={orientation}
      data-slot="scroll-area-scrollbar"
      className={mergeClassName(styles.scrollbar, className)}
    >
      <BaseScrollArea.Thumb data-slot="scroll-area-thumb" className={styles.thumb} />
    </BaseScrollArea.Scrollbar>
  )
}
