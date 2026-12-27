import { useSelector } from '@tanstack/react-form'
import { useId } from 'react'
import type { ReactNode } from 'react'
import { useFieldContext } from '../form/contexts'
import { hasIssue } from '../form/save/issues'
import { Field } from '../ui/components/field'
import { Input } from '../ui/components/input'
import type { InputProps } from '../ui/components/input'
import { FieldError } from './FieldError'

export interface FormTextFieldProps extends Omit<
  InputProps,
  'id' | 'name' | 'value' | 'defaultValue' | 'onChange' | 'onValueChange' | 'onBlur'
> {
  /** What the input asks for: "E-mail address". */
  label: ReactNode
  /** What explains the input under it, such as a rule for a password, until an error says more. */
  children?: ReactNode
}

/**
 * A label over an input that is always there, bound to the surrounding form field, with the
 * field's error under it in place of what explains it; a screen reader reads either with the
 * input. For a form whose fields are typed into
 * as they are and not shown and edited as an InlineField: signing in, where the browser fills
 * the fields in, or a few fields in a dialog.
 */
export function FormTextField({ label, children, ...props }: FormTextFieldProps) {
  const field = useFieldContext<string | null>()
  const id = useId()
  const explainedBy = useId()
  const submitted = useSelector(field.form.store, (state) => state.submissionAttempts > 0)
  const { isTouched, errors } = field.state.meta
  const invalid = (isTouched || submitted || hasIssue(field)) && errors.length > 0
  const explained = invalid || Boolean(children)
  return (
    <Field label={label} htmlFor={id} data-name={field.name}>
      <Input
        {...props}
        id={id}
        name={field.name}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={
          [props['aria-describedby'], explained && explainedBy].filter(Boolean).join(' ') ||
          undefined
        }
        value={field.state.value ?? ''}
        onChange={(event) => field.handleChange(event.target.value)}
        onBlur={field.handleBlur}
      />
      {explained && <div id={explainedBy}>{invalid ? <FieldError /> : children}</div>}
    </Field>
  )
}
