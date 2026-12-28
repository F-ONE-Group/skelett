import { use, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { LayoutMessagesContext } from '../../layouts/messages'
import styles from './FlowSteps.module.css'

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

export interface FlowStepsProps<Key extends string = string> extends ComponentPropsWithRef<'nav'> {
  /**
   * The steps, in order. The app decides which there are and which can be reached: a branch is
   * a step that is in the list or not.
   */
  steps: readonly FlowStep<Key>[]
  /** The step shown. */
  step: Key
  /** Goes to another step, by its number. */
  onStep: (step: Key) => void
}

/**
 * Where a person is in a task done step by step: the steps in a line, each its number over its
 * name, at the width its place gives it. Any step reached so far is reached again from its
 * number, so going back loses nothing. The page around it is the app's: the step itself, and
 * its action, such as Next.
 */
export function FlowSteps<Key extends string = string>({
  steps,
  step,
  onStep,
  className,
  ...props
}: FlowStepsProps<Key>) {
  const messages = use(LayoutMessagesContext).flowSteps
  const at = steps.findIndex((s) => s.key === step)
  // Where the steps say how they stand, a mark is its step's status; else a passed step is ticked.
  const tracked = steps.some((s) => s.status)
  const bar = useRef<HTMLOListElement>(null)
  const crowded = useCrowded(bar, steps.map((s) => s.key).join())
  return (
    <nav
      data-slot="flow-steps"
      aria-label={messages.steps}
      {...props}
      className={cx(styles.root, className)}
    >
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
                !tracked ? undefined : state === 'done' ? 'success' : stateIntents[state ?? 'open']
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

// Layouts import no components, so the bar draws its mark itself, on Lucide's grid.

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
