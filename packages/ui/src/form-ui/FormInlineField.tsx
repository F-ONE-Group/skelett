import { useSelector } from '@tanstack/react-form'
import type { AnyFieldApi } from '@tanstack/react-form'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { InlineField } from '../ui/components/inline-field'
import type { InlineFieldProps } from '../ui/components/inline-field'
import { useFieldContext, useFormContext } from '../form/contexts'
import { firstMessage } from '../form/messages'
import { hasIssue } from '../form/save/issues'
import { setUnparsed } from '../form/save/submit'
import { useAnnotations } from './annotations'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** InlineField's props without those the form supplies. */
export type FormInlineFieldProps = DistributiveOmit<
  InlineFieldProps,
  'value' | 'onValueChange' | 'onBlur' | 'error' | 'annotations' | 'onParseErrorChange' | 'name'
>

/**
 * An InlineField bound to the surrounding form field: it shows the field's value and commits
 * into it. Errors show once the field was edited or a submit was attempted, so an empty new
 * order does not open covered in "Required"; annotations (see Annotate) show at once. Text that
 * does not parse holds off saving, and the field is read-only while the form saves, as the saved
 * values replace what is shown.
 */
export function FormInlineField(props: FormInlineFieldProps) {
  const field = useFieldContext<unknown>()
  return (
    <BoundInlineField
      fields={[field]}
      value={field.state.value}
      onCommit={(value) => field.handleChange(value)}
      props={props}
    />
  )
}

type Of<Type extends FormInlineFieldProps['type']> = Extract<FormInlineFieldProps, { type: Type }>

/**
 * A value made of several fields' values: join gives it for the fields' values, by their names'
 * keys, or null for none; split gives the fields' values for it. Such as one option standing for
 * a party with its place, or one date kept on several rows.
 */
interface Joined<Value> {
  names: Record<string, string>
  join: (parts: Record<string, unknown>) => Value | null
  split: (value: Value) => Record<string, unknown>
  /** Values to write when cleared; omitted, every part becomes null. */
  clear?: () => Record<string, unknown>
}

/**
 * InlineField's props for a value stored in several form fields, with names mapping each part
 * of the value to its field.
 */
export type FormJoinedFieldProps =
  /** Each option's value maps to the field holding its flag. */
  | (Of<'badges'> & { names: Record<string, string> })
  /**
   * A select's options must include the joined value to show it. A decimal joins from and splits
   * into the API's form, "1240.50", such as for a value the API keeps as a number.
   */
  | (Of<'string' | 'longText' | 'decimal' | 'date' | 'time' | 'dateTime' | 'select'> &
      Joined<string>)

/**
 * An InlineField editing several form fields as one value, such as badges stored as separate
 * flags, a select whose options each set several fields, or one value kept on several rows. The
 * form's values keep the API's shape, so the server's issues on any part land on this field.
 * Rules on the parts go into the form's validators, reported on a part's name.
 */
export function FormJoinedField({ names, ...rest }: FormJoinedFieldProps) {
  const form = useFormContext() as unknown as FieldHost
  const parts = Object.keys(names)
  const badges = rest.type === 'badges'
  // Badges map to their flags by key; other values join from their parts and split back.
  const { join, split, clear, ...props } = rest as typeof rest & Partial<Joined<unknown>>
  return (
    <WithFields form={form} names={Object.values(names)}>
      {(fields) => {
        const values = fields.map((field) => field.state.value as unknown)
        const value = join
          ? join(Object.fromEntries(parts.map((part, i) => [part, values[i]])))
          : Object.fromEntries(parts.map((part, i) => [part, values[i] === true]))
        return (
          <BoundInlineField
            fields={fields}
            value={value}
            onCommit={(next) => {
              const picked =
                next === null
                  ? (clear?.() ?? null)
                  : split
                    ? split(next)
                    : (next as Record<string, unknown>)
              fields.forEach((field, i) => {
                const part = picked?.[parts[i]] ?? (badges ? false : null)
                if (!Object.is(part, field.state.value)) field.handleChange(part)
              })
            }}
            props={props as FormInlineFieldProps}
          />
        )
      }}
    </WithFields>
  )
}

// The form context is typed without the form's values, so its fields are mounted by plain name.
interface FieldHost {
  Field: (props: { name: string; children: (field: AnyFieldApi) => ReactNode }) => ReactNode
}

interface WithFieldsProps {
  form: FieldHost
  names: string[]
  children: (fields: AnyFieldApi[]) => ReactNode
}

/** Mounts a form field for each name, nested, and renders children with all of them. */
function WithFields({ form, names, children }: WithFieldsProps) {
  const [name, ...rest] = names
  if (name === undefined) return children([])
  return (
    <form.Field name={name}>
      {(field) => (
        <WithFields form={form} names={rest}>
          {(fields) => children([field, ...fields])}
        </WithFields>
      )}
    </form.Field>
  )
}

interface BoundInlineFieldProps {
  /** The form fields the InlineField edits; one, or several for one value made of parts. */
  fields: AnyFieldApi[]
  value: unknown
  /** Writes a committed value into the fields. */
  onCommit: (value: unknown) => void
  props: FormInlineFieldProps
}

/**
 * An InlineField editing one or more form fields as one value. Their errors and annotations
 * show as the field's, a change clears their issues (see showIssues), and leaving the field marks them all
 * touched.
 */
function BoundInlineField({ fields, value, onCommit, props }: BoundInlineFieldProps) {
  const { form } = fields[0]
  const submitted = useSelector(form.store, (state) => state.submissionAttempts > 0)
  const submitting = useSelector(form.store, (state) => state.isSubmitting)
  const names = fields.map((field) => field.name)
  // Unparsed text belongs to the value as a whole; it is kept under the first field's name.
  const [primary] = names
  const unparsed = useRef<string | null>(null)
  // The text follows the field when a removed row before it renames it, and stops holding off
  // saving when the field leaves the form, such as with its own row.
  useEffect(() => {
    if (unparsed.current !== null) setUnparsed(form, primary, unparsed.current)
    return () => setUnparsed(form, primary, null)
  }, [form, primary])
  const shown = submitted || fields.some((field) => field.state.meta.isTouched || hasIssue(field))
  const annotations = useAnnotations(names)
  const bound = {
    ...props,
    value,
    onValueChange: onCommit,
    onBlur: () => {
      for (const field of fields) field.handleBlur()
    },
    onParseErrorChange: (message: string | null) => {
      unparsed.current = message
      setUnparsed(form, primary, message)
    },
    name: names.join(' '),
    readOnly: props.readOnly || submitting,
    error: shown ? firstMessage(fields.flatMap((field) => field.state.meta.errors)) : undefined,
    annotations,
  } as InlineFieldProps
  return <InlineField {...bound} />
}
