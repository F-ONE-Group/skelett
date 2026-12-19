import {
  dateText,
  dateTimeText,
  decimalSeparator,
  parseDateText,
  parseDateTimeText,
  parseDecimal,
  parseInteger,
  parseTimeText,
} from '../../format'
import { LongTextEditor, TextEditor } from './Editors'
import type { TextEditorProps } from './Editors'
import { SelectEditor } from './SelectEditor'
import type { SelectOption } from './SelectEditor'
import type { InlineFieldProps } from './types'
import type { FieldParts } from './useFieldEdit'

// English until the i18n setup lands; kept together so they move as one.
const parseMessages = {
  invalidNumber: 'Enter a number',
  invalidInteger: 'Enter a whole number',
  invalidDate: 'Enter a date, such as 3.11 or 3.11.26',
  invalidTime: 'Enter a time on the 24-hour clock, such as 8 or 14:30',
  invalidDateTime: 'Enter a date and a time, such as 3.11 14:30',
  invalidZonedDateTime:
    'Enter a date and a time, such as 3.11 14:30. A time skipped as the clocks go forward does not exist.',
}

// Empty text clears the value; anything else must parse.
const orNull =
  <T,>(parse: (text: string) => T | undefined) =>
  (text: string): T | null | undefined =>
    text.trim() === '' ? null : parse(text)

type TextSettings = Pick<
  TextEditorProps<unknown>,
  'inputMode' | 'suffix' | 'initialText' | 'parse' | 'secret'
> & {
  /** Why the text does not parse. Without one, it always parses. */
  invalid?: string
}

function decimalSettings(value: string | null, locale: string): TextSettings {
  return {
    inputMode: 'decimal',
    initialText: (value ?? '').replace('.', decimalSeparator(locale)),
    parse: orNull((text) => parseDecimal(text, locale)),
    invalid: parseMessages.invalidNumber,
  }
}

/** How each type of value reads and writes as text. */
function textSettings(field: InlineFieldProps, locale: string): TextSettings | null {
  switch (field.type) {
    case 'string':
      return { initialText: field.value ?? '', parse: orNull((text) => text) }
    case 'secret':
      return {
        initialText: field.value ?? '',
        // As typed, spaces and all: empty text alone clears it.
        parse: (text) => (text === '' ? null : text),
        secret: field.autoComplete ?? 'current-password',
      }
    case 'currency':
      return { ...decimalSettings(field.value, locale), suffix: field.currency }
    case 'decimal':
      return decimalSettings(field.value, locale)
    case 'integer':
      return {
        inputMode: 'numeric',
        initialText: field.value === null ? '' : String(field.value),
        parse: orNull(parseInteger),
        invalid: parseMessages.invalidInteger,
      }
    case 'date':
      return {
        inputMode: 'decimal',
        initialText: field.value ? dateText(field.value, locale) : '',
        parse: orNull((text) => parseDateText(text, locale)),
        invalid: parseMessages.invalidDate,
      }
    case 'time':
      return {
        inputMode: 'decimal',
        initialText: field.value ?? '',
        parse: orNull(parseTimeText),
        invalid: parseMessages.invalidTime,
      }
    case 'dateTime':
      return {
        initialText: field.value ? dateTimeText(field.value, locale, field.timeZone) : '',
        parse: orNull((text) => parseDateTimeText(text, locale, new Date(), field.timeZone)),
        invalid: field.timeZone
          ? parseMessages.invalidZonedDateTime
          : parseMessages.invalidDateTime,
      }
    default:
      return null
  }
}

interface FieldEditorProps extends FieldParts {
  locale: string
  /** Shown in the empty editor. */
  placeholder?: string
  options: SelectOption[]
  onCreated: (option: SelectOption) => void
}

/** The editor that takes the value's place, by the field's type. */
export function FieldEditor({
  field,
  view,
  edit,
  locale,
  placeholder,
  options,
  onCreated,
}: FieldEditorProps) {
  const { seed, commit, finish, cancel, draft, setParseError } = edit
  const shared = { name: view.name, describedBy: view.describedBy, error: Boolean(view.error) }

  if (field.type === 'longText') {
    return (
      <LongTextEditor
        {...shared}
        initialText={field.value ?? ''}
        seed={seed}
        onCommit={commit}
        onCancel={cancel}
        onDraft={draft}
      />
    )
  }
  if (field.type === 'select' || field.type === 'multiSelect') {
    const { value } = field
    return (
      <SelectEditor
        {...shared}
        multiple={field.type === 'multiSelect'}
        initial={value === null ? [] : Array.isArray(value) ? value : [value]}
        initialQuery={seed}
        options={options}
        onSearch={field.onSearch}
        onCreate={field.onCreate}
        onCreated={onCreated}
        onCommit={(values, end) =>
          commit(field.type === 'multiSelect' ? values : (values[0] ?? null), end)
        }
        onCancel={finish}
        onError={setParseError}
        locale={locale}
      />
    )
  }
  const settings = textSettings(field, locale)
  if (!settings) return null
  const { invalid, ...text } = settings
  return (
    <TextEditor
      {...shared}
      {...text}
      placeholder={placeholder}
      seed={seed}
      onCommit={commit}
      onCancel={cancel}
      onDraft={draft}
      onTextChange={() => setParseError(null)}
      onInvalid={() => invalid && setParseError(invalid)}
    />
  )
}
