import { useState } from 'react'
import { Button } from '../button'
import type { ButtonIntent, ButtonProps, ButtonSize, ButtonVariant } from '../button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../dropdown-menu'
import { ChevronDownIcon } from '../Icons'
import { Spinner } from '../spinner'
import styles from './SplitButton.module.css'

export interface SplitButtonOption<Value extends string = string> {
  value: Value
  /** What the button says while it does this, and what the menu calls it. */
  label: string
}

type ClickEvent = Parameters<NonNullable<ButtonProps['onClick']>>[0]

export interface SplitButtonProps<Value extends string = string> {
  /** What the button can do. Uncontrolled, it starts as the first. */
  options: readonly [SplitButtonOption<Value>, ...SplitButtonOption<Value>[]]
  /** The option the button does now. Omit it to let the button keep its own. */
  value?: Value
  /** Uncontrolled: the option the button starts as. @default the first option */
  defaultValue?: Value
  /** The user switched the button to another option. Switching does not do it. */
  onValueChange?: (value: Value) => void
  /** The button was pressed, to do the option it shows. */
  onClick?: (value: Value, event: ClickEvent) => void
  /** Accessible name of the control that switches the button, such as "How to save". */
  switchLabel: string
  variant?: ButtonVariant
  intent?: ButtonIntent
  size?: ButtonSize
  /** Neither pressing nor switching. */
  disabled?: boolean
  /** Pending state of the action: shows a spinner, and neither pressing nor switching. */
  loading?: boolean
}

/**
 * A button that does one of several things: it says which, and the control joined to its end
 * opens a menu that switches it to another. Switching only changes what the next press does.
 * Use it where one way of doing something is the usual one and the others are rare, such as
 * saving and saving as a draft.
 */
export function SplitButton<Value extends string = string>({
  options,
  value,
  defaultValue,
  onValueChange,
  onClick,
  switchLabel,
  variant = 'solid',
  intent,
  size,
  disabled = false,
  loading = false,
}: SplitButtonProps<Value>) {
  const [own, setOwn] = useState(defaultValue ?? options[0].value)
  const chosen = value ?? own
  const option = options.find((each) => each.value === chosen) ?? options[0]
  const appearance = { variant, intent, size }

  function switchTo(next: Value) {
    setOwn(next)
    onValueChange?.(next)
  }

  return (
    <span className={styles.root} data-slot="split-button" data-variant={variant}>
      <Button
        {...appearance}
        className={styles.action}
        disabled={disabled}
        loading={loading}
        onClick={(event) => onClick?.(option.value, event)}
      >
        {loading && <Spinner data-icon="inline-start" />}
        {option.label}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button {...appearance} iconOnly className={styles.switch} />}
          aria-label={switchLabel}
          disabled={disabled || loading}
        >
          <ChevronDownIcon data-icon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuRadioGroup
            aria-label={switchLabel}
            value={option.value}
            onValueChange={(next: Value) => switchTo(next)}
          >
            {options.map((each) => (
              <DropdownMenuRadioItem key={each.value} value={each.value} closeOnClick>
                {each.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
