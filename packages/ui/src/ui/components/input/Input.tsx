import { Input as BaseInput } from '@base-ui/react/input'
import { cx, mergeClassName } from '../../utils/classNames'
import fieldStyles from '../field.module.css'
import styles from './Input.module.css'

export type InputSize = 'sm' | 'md' | 'lg'

export interface InputProps extends Omit<BaseInput.Props, 'size'> {
  /**
   * Control height. Replaces the native size attribute, a width in characters:
   * set the width with CSS instead.
   * @default 'md'
   */
  size?: InputSize
}

/**
 * A styled Base UI input. Inside Base UI's Field it becomes the field's control and reflects
 * its validity; on its own, set aria-invalid to mark an invalid value.
 */
export function Input({ size = 'md', className, ...props }: InputProps) {
  return (
    <BaseInput
      {...props}
      data-slot="input"
      data-size={size}
      className={mergeClassName(cx(fieldStyles.control, styles.root), className)}
    />
  )
}
