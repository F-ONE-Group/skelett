import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode, RefObject } from 'react'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDecimal,
  formatInteger,
  formatTime,
  useLocale,
} from '../../format'
import { Badge } from '../badge'
import { FieldEditor } from './FieldEditor'
import { FieldEnd } from './FieldEnd'
import { FieldFrame } from './FieldFrame'
import { fieldView, writingHint } from './fieldView'
import type { CreateOption, SearchOptions, SelectOption } from './SelectEditor'
import type {
  Annotation,
  AnnotationAction,
  BadgeOption,
  BadgesFieldProps,
  InlineFieldProps,
  ValueFieldProps,
} from './types'
import { useFieldEdit } from './useFieldEdit'
import type { FieldEdit, FieldParts } from './useFieldEdit'
import styles from './InlineField.module.css'

export type {
  Annotation,
  AnnotationAction,
  BadgeOption,
  CreateOption,
  InlineFieldProps,
  SearchOptions,
  SelectOption,
}

/**
 * A value in a frame, captioned by its label, that edits in place. Click it, or focus it and
 * press Enter or F2, to edit: an input takes the value's place, for dates and times too, which
 * are typed as text. As in a spreadsheet, typing on a focused field starts the edit with the
 * typed text in place of the value. Enter or blur commits, Escape cancels, and Tab commits and
 * moves on. Badges toggle in place without an edit mode.
 *
 * The field is controlled: it reports committed values and shows the error and annotations it
 * is given, while the surrounding form owns validation and saving. Only text that does not
 * parse, such as "abc" for a number, is caught here, and keeps the editor open until it is
 * fixed or cancelled.
 */
export function InlineField(props: InlineFieldProps) {
  const appLocale = useLocale()
  const { locale = appLocale, placeholder = '—' } = props
  // A date or time's empty editor shows how to write one, with the values of the moment the
  // field appeared. The display keeps its placeholder: an example there would read as a value.
  const [now] = useState(() => new Date())
  const hint = writingHint(
    props.type,
    locale,
    now,
    props.type === 'dateTime' ? props.timeZone : undefined,
  )
  const labelId = useId()
  const edit = useFieldEdit(props)
  const view = fieldView(props, edit.parseError ?? props.error, labelId)
  const parts = { field: props, view, edit }
  // Long text edits in the larger box, which leaves the display in place.
  const [expanded, setExpanded] = useState(false)
  // Counts its openings, so that each starts a new editor: see FieldEnd.
  const [opening, setOpening] = useState(0)
  function expand() {
    setOpening((count) => count + 1)
    setExpanded(true)
  }
  const displayRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const { visibility, onBoxFocus, onBoxBlur } = useMarkerVisibility(edit)

  return (
    <FieldFrame
      {...parts}
      rootRef={rootRef}
      onBoxFocus={onBoxFocus}
      onBoxBlur={onBoxBlur}
      end={
        <FieldEnd
          {...parts}
          visibility={visibility}
          expansion={{ expanded, opening, expand, setExpanded, rootRef, displayRef }}
        />
      }
    >
      {props.type === 'badges' ? (
        <BadgeToggles {...parts} field={props} />
      ) : (
        <FieldValue
          {...parts}
          field={props}
          locale={locale}
          placeholder={placeholder}
          hint={hint}
          displayRef={displayRef}
          onExpand={view.canExpand ? expand : undefined}
        />
      )}
    </FieldFrame>
  )
}

/** The marker's messages show on hover, and while the field has keyboard focus. */
function useMarkerVisibility(edit: FieldEdit) {
  const [hovered, setHovered] = useState(false)
  const [focusVisible, setFocusVisible] = useState(false)

  function onBoxFocus(target: HTMLElement) {
    edit.setRefocus(false)
    // An adornment button shows its own tooltip rather than the marker's.
    const onAdornment = target.classList.contains(styles.adornmentAction)
    setFocusVisible(!onAdornment && target.matches(':focus-visible'))
  }

  return {
    visibility: { hovered, setHovered, focusVisible, setFocusVisible },
    onBoxFocus,
    onBoxBlur: () => setFocusVisible(false),
  }
}

/* Display ----------------------------------------------------------------------------------- */

/** Small visuals on the value line, on one side of the value. */
function Adornments({
  annotations,
  side,
}: {
  annotations: readonly Annotation[]
  side: 'start' | 'end'
}) {
  const nodes = annotations.filter(
    (a) => a.adornment && !a.adornmentAction && (a.side ?? 'start') === side,
  )
  if (nodes.length === 0) return null
  return (
    <span className={styles.adornment}>
      {nodes.map((a, index) => (
        <span key={index}>{a.adornment}</span>
      ))}
    </span>
  )
}

/**
 * A select's options, then those created or found in the field until the options passed in
 * include them.
 */
function fieldOptions(field: ValueFieldProps, created: SelectOption[]) {
  if (field.type !== 'select' && field.type !== 'multiSelect') return []
  return [
    ...field.options,
    ...created.filter((c) => !field.options.some((o) => o.value === c.value)),
  ]
}

interface FieldValueProps extends FieldParts<ValueFieldProps> {
  locale: string
  placeholder: string
  /** How a value of the type is written, for the editor while it is empty. */
  hint?: string
  displayRef: RefObject<HTMLButtonElement | null>
  onExpand?: () => void
}

/** The value, or the editor taking its place while the field edits. */
function FieldValue(props: FieldValueProps) {
  const { field, view, edit, locale, placeholder, hint, displayRef, onExpand } = props
  const [created, setCreated] = useState<SelectOption[]>([])
  const options = fieldOptions(field, created)
  const text = formatValue(field, locale, options)
  const value = (
    <span
      className={styles.value}
      data-empty={text === null || undefined}
      title={text ?? undefined}
    >
      {text ?? placeholder}
    </span>
  )
  const start = <Adornments annotations={view.annotations} side="start" />
  const end = <Adornments annotations={view.annotations} side="end" />

  if (field.readOnly) {
    return (
      <div className={styles.display}>
        {start}
        {field.type === 'longText' && text !== null ? (
          // It scrolls, so it is reached by the keyboard and named as the field.
          <span
            className={styles.value}
            tabIndex={0}
            role="region"
            {...view.name}
            aria-describedby={view.describedBy}
          >
            {text}
          </span>
        ) : (
          value
        )}
        {end}
      </div>
    )
  }
  if (edit.editing) {
    return (
      <FieldEditor
        field={field}
        view={view}
        edit={edit}
        locale={locale}
        placeholder={hint}
        options={options}
        onCreated={(option) =>
          setCreated((current) => [
            ...current.filter((known) => known.value !== option.value),
            option,
          ])
        }
      />
    )
  }
  return (
    <DisplayButton {...{ field, view, edit, displayRef, onExpand }}>
      {start}
      <span id={view.valueId} className={styles.valueSlot}>
        {value}
      </span>
      {end}
    </DisplayButton>
  )
}

interface DisplayButtonProps extends FieldParts<ValueFieldProps> {
  displayRef: RefObject<HTMLButtonElement | null>
  onExpand?: () => void
  children: ReactNode
}

/** The value as a button, which starts the edit on a click, F2 or typing. */
function DisplayButton({ field, view, edit, displayRef, onExpand, children }: DisplayButtonProps) {
  function onKeyDown(event: KeyboardEvent) {
    const typed = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
    if (event.key === 'F2' && event.shiftKey && onExpand) {
      event.preventDefault()
      onExpand()
    } else if (event.key === 'F2' || typed) {
      event.preventDefault()
      edit.edit(typed ? event.key : undefined)
    }
  }

  return (
    <button
      ref={displayRef}
      type="button"
      autoFocus={edit.refocus}
      className={styles.display}
      disabled={field.disabled}
      {...view.name}
      aria-describedby={[view.valueId, view.describedBy].filter(Boolean).join(' ')}
      aria-invalid={view.error ? true : undefined}
      onClick={() => edit.edit()}
      onKeyDown={onKeyDown}
    >
      {children}
    </button>
  )
}

function formatValue(props: ValueFieldProps, locale: string, options: SelectOption[]) {
  if (props.value === null || props.value === '') return null
  // A value missing from the options, such as one still loading, shows as is.
  const label = (value: string) => options.find((o) => o.value === value)?.label ?? value
  switch (props.type) {
    case 'string':
      return props.display ? props.display(props.value) : props.value
    case 'secret':
      return '•'.repeat(props.value.length)
    case 'longText':
      return props.value
    case 'currency':
      return formatCurrency(props.value, props.currency, locale)
    case 'decimal':
      return formatDecimal(props.value, props.fractionDigits ?? 2, locale)
    case 'integer':
      return formatInteger(props.value, locale)
    case 'date':
      return formatDate(props.value, locale)
    case 'time':
      return formatTime(props.value, locale)
    case 'dateTime':
      return formatDateTime(props.value, locale, props.timeZone)
    case 'select':
      return label(props.value)
    case 'multiSelect':
      return props.value.length > 0 ? props.value.map(label).join(', ') : null
  }
}

/**
 * Every option as a badge: on is solid in its intent, off is a muted outline. Clicking one
 * flips it and commits at once. Read-only and disabled fields show the same states, disabled.
 */
function BadgeToggles({ field, view, edit }: FieldParts<BadgesFieldProps>) {
  const { value, options, disabled } = field
  const interactive = !field.readOnly && !disabled
  return (
    <div
      role="group"
      {...view.name}
      aria-describedby={view.describedBy}
      className={styles.badges}
      data-disabled={disabled || undefined}
    >
      <Adornments annotations={view.annotations} side="start" />
      {options.map((option) => {
        const on = Boolean(value[option.value])
        return (
          <Badge
            key={option.value}
            intent={on ? (option.intent ?? 'accent') : 'neutral'}
            variant={on ? 'solid' : 'outline'}
            className={styles.badge}
            data-on={on || undefined}
            title={option.label}
            // Inert badges stay toggle buttons, disabled, so their state is still announced.
            render={<button type="button" aria-pressed={on} disabled={!interactive} />}
            onClick={
              interactive
                ? () => edit.commit({ ...value, [option.value]: !on }, 'pointer')
                : undefined
            }
          >
            {option.label}
          </Badge>
        )
      })}
      <Adornments annotations={view.annotations} side="end" />
    </div>
  )
}
