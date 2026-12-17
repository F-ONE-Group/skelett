import type { ComponentPropsWithRef, ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { Label } from '../label'
import styles from './Field.module.css'

export interface FieldProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** What the control asks for: "E-mail address". */
  label: ReactNode
  /** The id of the control the label names. */
  htmlFor: string
  /** The control, and what explains it under it, such as a rule for a password. */
  children: ReactNode
}

/**
 * A label over its control, apart by a small gap, with what explains the control under it: a
 * form's field where it is not an InlineField, such as on a sign-in card. Fields one after
 * another are spaced by what holds them, such as a CardContent.
 */
export function Field({ label, htmlFor, className, children, ...props }: FieldProps) {
  return (
    <div data-slot="field" {...props} className={cx(styles.root, className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  )
}
