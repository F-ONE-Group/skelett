import { use, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { LayoutMessagesContext } from '../messages'
import { PageHeader } from '../page-header'
import styles from './FlowPage.module.css'

/**
 * How far a step's work is, whichever step is shown and whether or not it can be opened:
 * open, nothing of it is settled yet; stale, it changed since it was last settled; working, it
 * is being settled now; attention, it is settled and something is left to put right; done, it
 * is settled.
 */
export type FlowStepState = 'open' | 'stale' | 'working' | 'attention' | 'done'

export interface FlowStepStatus {
  state: FlowStepState
  /** The state in the app's words, such as "Changed since the last check". */
  label: string
}

export interface FlowStep<Key extends string = string> {
  /** Names the step to the app, such as in the URL. */
  key: Key
  /** The step's name under its number, in a word or two. */
  label: ReactNode
  /** Not reachable yet, such as every step after one that is not answered. */
  disabled?: boolean
  /**
   * How far the step's work is, shown on its mark. Where any step says it, no step is ticked
   * for having been passed: a mark then says how its step stands, not where the page is.
   */
  status?: FlowStepStatus
}

export interface FlowPageProps<Key extends string = string> extends Omit<
  ComponentPropsWithRef<'div'>,
  'title'
> {
  /** The record the task is done on, as the page's heading. */
  title: ReactNode
  /** Where the task was started from, before its name: links to the pages above it. */
  trail?: ReactNode
  /** How the record stands, beside its name: Badges. */
  status?: ReactNode
  /** At the header's end, such as what else is done to the record: an ActionGroup. */
  actions?: ReactNode
  /**
   * The steps, in order. The app decides which there are and which can be reached: a branch is
   * a step that is in the list or not, so the page holds no logic of its own.
   */
  steps: readonly FlowStep<Key>[]
  /** The step shown. */
  step: Key
  /** Goes to another step: by its number, or by Back. */
  onStep: (step: Key) => void
  /** What has to be read before the step, such as what is still open. */
  notice?: ReactNode
  /**
   * The step's one action, such as Next or File: a Button. It stands in a bar of its own at the
   * bottom, apart from the step's questions, in sight at every height, with Back before it from
   * the second step on.
   */
  action: ReactNode
  /**
   * A way past the step that leaves it for later, apart from the action at the step's end: what
   * it is called, such as "Skip for now", and in a line or two what leaving it means.
   */
  skip?: FlowSkip
  /** The step: Questions, Panels, a Timeline, one under the other. */
  children?: ReactNode
}

export interface FlowSkip {
  label: ReactNode
  onSkip: () => void
  /** What leaving the step for later means, and where it is taken up again. */
  note?: ReactNode
}

/**
 * The page of one task done on one record, step by step, as a person is guided through it: the
 * record's name, where they are in the steps, the step itself in one column at a reading width,
 * and the step's action in a bar at the bottom. Any step reached so far is reached again from its
 * number, so going back loses nothing. Beside RecordPage and ListPage, it is the page for doing,
 * where they are for looking.
 */
export function FlowPage<Key extends string = string>({
  title,
  trail,
  status,
  actions,
  steps,
  step,
  onStep,
  notice,
  action,
  skip,
  className,
  children,
  ...props
}: FlowPageProps<Key>) {
  const messages = use(LayoutMessagesContext).flowPage
  const at = steps.findIndex((s) => s.key === step)
  const previous = at > 0 ? steps[at - 1] : undefined
  // Where the steps say how they stand, a mark is its step's status; else a passed step is ticked.
  const tracked = steps.some((s) => s.status)
  const bar = useRef<HTMLOListElement>(null)
  const crowded = useCrowded(bar, steps.map((s) => s.key).join())
  return (
    <div data-slot="flow-page" {...props} className={cx(styles.root, className)}>
      <PageHeader title={title} status={status} actions={actions}>
        {trail}
      </PageHeader>
      <nav aria-label={messages.steps}>
        <ol ref={bar} className={styles.steps} data-crowded={crowded ? '' : undefined}>
          {steps.map((s, index) => {
            const state = tracked ? (s.status?.state ?? 'open') : index < at ? 'done' : undefined
            return (
              <li
                key={s.key}
                className={styles.step}
                data-state={index < at ? 'past' : index === at ? 'current' : 'next'}
                data-status={state}
                data-tracked={tracked || undefined}
                data-intent={
                  !tracked
                    ? undefined
                    : state === 'done'
                      ? 'success'
                      : stateIntents[state ?? 'open']
                }
              >
                <button
                  type="button"
                  className={styles.stepButton}
                  disabled={s.disabled}
                  aria-current={index === at ? 'step' : undefined}
                  title={s.status?.label}
                  onClick={() => onStep(s.key)}
                >
                  <span className={styles.number} aria-hidden>
                    {state === 'done' ? <Tick /> : state === 'attention' ? '!' : index + 1}
                  </span>
                  <span className={styles.label}>{s.label}</span>
                  {s.status && <span className={styles.status}>{s.status.label}</span>}
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
      {notice && <div className={styles.notice}>{notice}</div>}
      <div className={styles.body}>
        {children}
        {skip && (
          <div className={styles.skip}>
            <button type="button" className={styles.skipButton} onClick={skip.onSkip}>
              {skip.label}
              <Chevron />
            </button>
            {skip.note && <p className={styles.skipNote}>{skip.note}</p>}
          </div>
        )}
      </div>
      <div className={styles.bar}>
        {previous && (
          <button
            type="button"
            className={styles.back}
            aria-label={messages.back}
            disabled={previous.disabled}
            onClick={() => onStep(previous.key)}
          >
            <BackArrow />
          </button>
        )}
        <div className={styles.action}>{action}</div>
      </div>
    </div>
  )
}

/**
 * Whether the bar is too narrow for every step's name to stand whole, so that the names break
 * inside a word instead of the bar running off the page. It is measured with the names whole,
 * whichever way they show, and again whenever the bar or a name changes its size: as the page is
 * resized, as another step is shown, whose name is bold, and as the font arrives.
 */
function useCrowded(bar: { current: HTMLOListElement | null }, keys: string) {
  const [crowded, setCrowded] = useState(false)
  useLayoutEffect(() => {
    const element = bar.current
    if (!element) return
    const measure = () => {
      const shown = element.hasAttribute('data-crowded')
      element.removeAttribute('data-crowded')
      const over = element.scrollWidth > element.clientWidth
      element.toggleAttribute('data-crowded', shown)
      setCrowded(over)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    for (const name of element.querySelectorAll(`.${styles.label}`)) observer.observe(name)
    return () => observer.disconnect()
    // The keys say which names there are to watch.
  }, [bar, keys])
  return crowded
}

// The colour family of a mark whose step says how it stands.
const stateIntents: Record<FlowStepState, 'neutral' | 'accent' | 'warning' | 'success'> = {
  open: 'neutral',
  stale: 'neutral',
  working: 'accent',
  attention: 'warning',
  done: 'success',
}

// Layouts import no components, so the page draws its marks itself, on Lucide's grid.

const Chevron = () => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    focusable="false"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
)

const Tick = () => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth={3}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    focusable="false"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
)

const BackArrow = () => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    focusable="false"
  >
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
)
