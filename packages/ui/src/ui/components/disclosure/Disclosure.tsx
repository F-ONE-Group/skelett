import { Collapsible } from '@base-ui/react/collapsible'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { revealEvent } from '../../utils/reveal'
import { ChevronRightIcon } from '../Icons'
import type { Intent } from '../intent'
import styles from './Disclosure.module.css'

export interface DisclosureProps {
  /** What is inside, in one line, read while it is closed: "Delivery · Linz · 12 Nov". */
  summary: ReactNode
  /** Where it stands, at the line's end: a Badge. */
  status?: ReactNode
  /**
   * Beside the line and not part of what opens it, so it works while closed: an ActionMenu.
   */
  action?: ReactNode
  /** Whether it is open. Omit it to let it keep that itself. */
  open?: boolean
  /** Uncontrolled: whether it starts open. @default false */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /**
   * The colour of its frame: danger or warning for what has to be seen, which an app also
   * opens from the start.
   * @default 'neutral'
   */
  intent?: Intent
  className?: string
  /** What it holds: panels, rows, text. It stays as it was left while closed. */
  children?: ReactNode
}

/**
 * Details that open in place, under a line that sums them up. Each opens and closes by itself,
 * so several stay open side by side. What it holds stays mounted while closed: a draft in its
 * fields is kept, and it stays with its item when a list is reordered, as long as the item
 * keeps its key. A field inside that has to be shown, such as one a check points to, opens it
 * first (see focusField).
 */
export function Disclosure({
  summary,
  status,
  action,
  open,
  defaultOpen = false,
  onOpenChange,
  intent = 'neutral',
  className,
  children,
}: DisclosureProps) {
  const [own, setOwn] = useState(defaultOpen)
  const isOpen = open ?? own
  const change = (next: boolean) => {
    setOwn(next)
    onOpenChange?.(next)
  }
  // Something inside asks to be seen: open, and say so by cancelling the event.
  const listen = (element: HTMLDivElement | null) => {
    if (!element) return
    const onReveal = (event: Event) => {
      if (element.dataset.open !== undefined) return
      event.preventDefault()
      change(true)
    }
    element.addEventListener(revealEvent, onReveal)
    return () => element.removeEventListener(revealEvent, onReveal)
  }
  return (
    <Collapsible.Root
      ref={listen}
      data-slot="disclosure"
      data-intent={intent}
      open={isOpen}
      onOpenChange={change}
      className={cx(styles.root, className)}
    >
      <div className={styles.bar}>
        <Collapsible.Trigger className={styles.trigger}>
          <ChevronRightIcon className={styles.chevron} />
          <span className={styles.summary}>{summary}</span>
          {status && <span className={styles.status}>{status}</span>}
        </Collapsible.Trigger>
        {action && <div className={styles.action}>{action}</div>}
      </div>
      <Collapsible.Panel keepMounted className={styles.panel}>
        <div className={styles.content}>{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
