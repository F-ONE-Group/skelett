import type { ComponentPropsWithRef } from 'react'
import { cx } from '../../utils/classNames'
import styles from './Label.module.css'

/**
 * Native label props. Associate the label with htmlFor and the control's id, or wrap the control.
 * Inside Base UI's Field, use Field.Label, which links itself to Field.Control; it can render
 * this component for Skelett styling: <Field.Label render={<Label />}>Carrier</Field.Label>.
 */
export type LabelProps = ComponentPropsWithRef<'label'>

/**
 * A text label for a form control. It dims when its control is disabled: a wrapped control,
 * the control directly after it, a data-disabled container such as Base UI's Field.Root,
 * or its own data-disabled attribute (set by Field.Label).
 */
export function Label({ className, ...props }: LabelProps) {
  return <label {...props} data-slot="label" className={cx(styles.root, className)} />
}
