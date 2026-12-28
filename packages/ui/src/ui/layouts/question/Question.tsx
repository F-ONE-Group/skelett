import { use, useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { LevelContext } from '../level'
import styles from './Question.module.css'

export interface QuestionProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  /** The question, as a person would ask it: "Which way is the truck going?" */
  title: ReactNode
  /** A line under it, where the question needs one. */
  description?: ReactNode
  /** What answers it: Choices, or a Panel of fields. */
  children?: ReactNode
}

/**
 * One question of a task's step, as FlowSteps leads through them, in large type, with what answers it under it. A step asks
 * few, so each is read on its own.
 */
export function Question({ title, description, className, children, ...props }: QuestionProps) {
  const level = use(LevelContext)
  const titleId = useId()
  const Heading = `h${Math.min(level, 6)}` as 'h2'
  return (
    <section
      data-slot="question"
      aria-labelledby={titleId}
      {...props}
      className={cx(styles.root, className)}
    >
      <Heading id={titleId} className={styles.title}>
        {title}
      </Heading>
      {description && <p className={styles.description}>{description}</p>}
      <LevelContext value={level + 1}>{children}</LevelContext>
    </section>
  )
}
