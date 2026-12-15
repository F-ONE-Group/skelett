import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import fieldStyles from '../field.module.css'
import styles from './Textarea.module.css'

export type TextareaProps = ComponentPropsWithRef<'textarea'>

/**
 * A styled native textarea that grows with its content where the browser supports
 * field-sizing; cap it with max-block-size. Set aria-invalid to mark an invalid value.
 * Inside Base UI's Field, render it as the control: <Field.Control render={<Textarea />} />.
 */
export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      {...props}
      data-slot="textarea"
      className={cx(fieldStyles.control, styles.root, className)}
    />
  )
}
