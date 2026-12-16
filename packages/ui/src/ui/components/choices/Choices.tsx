import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import type { ReactNode } from 'react'
import { cx } from '../../utils/classNames'
import { CircleCheckIcon } from '../Icons'
import styles from './Choices.module.css'

export interface ChoiceOption<Value extends string = string> {
  value: Value
  label: ReactNode
  /** A line under the label: what the choice means. */
  description?: ReactNode
  /** Leads the tile, such as an icon or a picture of the choice. */
  icon?: ReactNode
  /** A word beside the label, such as Suggested. */
  badge?: ReactNode
  disabled?: boolean
}

export interface ChoicesProps<Value extends string = string> {
  /** Names the choices to screen readers; a Question over them shows it. */
  'aria-label'?: string
  'aria-labelledby'?: string
  /** The chosen value, or null while none is. */
  value: Value | null
  options: readonly ChoiceOption<Value>[]
  onValueChange: (value: Value) => void
  /** None can be chosen, such as once what they decide is under way. */
  disabled?: boolean
  className?: string
}

/**
 * One answer of a few, each a tile with an icon, a name and a line under it, chosen with one tap
 * or with the arrow keys, as radio buttons are. Two choices stand side by side; more fill as many
 * columns of at least 11rem as fit, so a phone shows them one under the other. For more than
 * six, use a select.
 */
export function Choices<Value extends string = string>({
  value,
  options,
  onValueChange,
  disabled,
  className,
  ...props
}: ChoicesProps<Value>) {
  return (
    <RadioGroup
      {...props}
      data-slot="choices"
      data-count={options.length === 2 ? 'two' : undefined}
      // null, not undefined, while none is chosen: the group then follows the app's value.
      value={value}
      onValueChange={(next) => onValueChange(next as Value)}
      disabled={disabled}
      className={cx(styles.root, className)}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={styles.choice}
        >
          {option.icon && <span className={styles.icon}>{option.icon}</span>}
          <span className={styles.text}>
            <span className={styles.label}>
              {option.label}
              {option.badge && <span className={styles.badge}>{option.badge}</span>}
            </span>
            {option.description && <span className={styles.description}>{option.description}</span>}
          </span>
          <Radio.Indicator className={styles.check}>
            <CircleCheckIcon />
          </Radio.Indicator>
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
