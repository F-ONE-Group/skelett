import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { PageHeader } from '../page-header'
import styles from './FlowPage.module.css'

export interface FlowStep<Key extends string = string> {
  /** Names the step to the app, such as in the URL. */
  key: Key
  /** The step's name under its number, in a word or two. */
  label: ReactNode
  /** Not reachable yet, such as every step after one that is not answered. */
  disabled?: boolean
}

export interface FlowPageProps<Key extends string = string> extends Omit<
  ComponentPropsWithRef<'div'>,
  'title'
> {
  /** The record the task is done on, as the page's heading. */
  title: ReactNode
  /** Where the task was started from, before its name: links to the pages above it. */
  trail?: ReactNode
  /** At the header's end, such as how the record stands, as a Badge. */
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
  const at = steps.findIndex((s) => s.key === step)
  const previous = at > 0 ? steps[at - 1] : undefined
  return (
    <div data-slot="flow-page" {...props} className={cx(styles.root, className)}>
      <PageHeader title={title} actions={actions}>
        {trail}
      </PageHeader>
      <nav aria-label="Steps">
        <ol className={styles.steps}>
          {steps.map((s, index) => (
            <li
              key={s.key}
              className={styles.step}
              data-state={index < at ? 'past' : index === at ? 'current' : 'next'}
            >
              <button
                type="button"
                className={styles.stepButton}
                disabled={s.disabled}
                aria-current={index === at ? 'step' : undefined}
                onClick={() => onStep(s.key)}
              >
                <span className={styles.number} aria-hidden>
                  {index < at ? <Tick /> : index + 1}
                </span>
                <span className={styles.label}>{s.label}</span>
              </button>
            </li>
          ))}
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
            aria-label="Back"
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
