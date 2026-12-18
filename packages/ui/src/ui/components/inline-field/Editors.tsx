import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { Input } from '../input'
import { Textarea } from '../textarea'
import styles from './InlineField.module.css'

/** How an edit ended; keyboard endings move focus back to the field. */
export type EditEnd = 'keyboard' | 'pointer'

/** Names the inline input: by the visible label's id, or by aria-label without one. */
export type AccessibleName = { 'aria-labelledby'?: string; 'aria-label'?: string }

/** The text typed to start the edit is a draft as well: reported once, as the editor appears. */
function useSeedDraft(seed: string | undefined, onDraft: (text: string) => void) {
  useEffect(() => {
    if (seed !== undefined) onDraft(seed)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- once, as the edit starts
  }, [])
}

/* Inline editors ---------------------------------------------------------------------------- */

export interface TextEditorProps<T> {
  /** The value as text, which committing unchanged leaves the value as it is. */
  initialText: string
  /** Text typed to start the edit, which replaces the value's text, the caret after it. */
  seed?: string
  /** Returns undefined for text that is not a valid value. */
  parse: (text: string) => T | undefined
  /** Hands over a parsed value; the field then leaves edit mode. */
  onCommit: (value: T, end: EditEnd) => void
  /** Called when the text does not parse, so the field can show why. */
  onInvalid: () => void
  onCancel: (end: EditEnd) => void
  /** Any edit clears the parse error until the next commit. */
  onTextChange: () => void
  /** The value the text typed so far parses to, as it is typed: undefined when it does not. */
  onDraft?: (value: T | undefined) => void
  /** Marks the input invalid: a parse error, or the error the field was given. */
  error?: boolean
  name: AccessibleName
  /** The id of the element carrying the error message. */
  describedBy?: string
  inputMode?: 'text' | 'decimal' | 'numeric'
  /** Hides the text as it is typed, and says what the browser fills it with. */
  secret?: 'current-password' | 'new-password'
  /** Shown inside the input's end, such as a currency code. */
  suffix?: string
  placeholder?: string
}

/**
 * Replaces the value in place. Enter and blur commit; text that does not parse keeps the editor
 * open with the error. Escape restores the previous value.
 */
export function TextEditor<T>(props: TextEditorProps<T>) {
  const { seed, error, name, describedBy, inputMode, secret, suffix, placeholder } = props
  const editing = useTextEdit(props)

  return (
    <div className={styles.editor}>
      <Input
        size="sm"
        type={secret ? 'password' : undefined}
        autoComplete={secret}
        inputMode={inputMode}
        placeholder={placeholder}
        {...name}
        aria-invalid={error || undefined}
        aria-describedby={describedBy}
        autoFocus
        // The value's text is selected, to type over; typed text keeps the caret after it.
        onFocus={(event) => {
          const input = event.currentTarget
          if (seed === undefined) input.select?.()
          else input.setSelectionRange?.(input.value.length, input.value.length)
        }}
        {...editing}
        data-suffix={suffix ? '' : undefined}
      />
      {suffix && (
        <span className={styles.suffix} aria-hidden>
          {suffix}
        </span>
      )}
    </div>
  )
}

/** The input's value and the handlers that change and end the edit. */
function useTextEdit<T>({
  initialText,
  seed,
  parse,
  onCommit,
  onInvalid,
  onCancel,
  onTextChange,
  onDraft,
}: TextEditorProps<T>) {
  const [text, setText] = useState(seed ?? initialText)
  useSeedDraft(seed, (typed) => onDraft?.(parse(typed)))
  // The text last committed, so a blur after Enter does not commit it again.
  const submitted = useRef<string | null>(null)
  // Escape unmounts the input; the guard keeps a late blur from committing afterwards.
  const cancelled = useRef(false)

  function commit(end: EditEnd) {
    if (cancelled.current || submitted.current === text) return
    // Unchanged text is no edit, even where parsing it would spell the value differently.
    if (text === initialText) return onCancel(end)
    const parsed = parse(text)
    if (parsed === undefined) return onInvalid()
    submitted.current = text
    onCommit(parsed, end)
  }

  return {
    value: text,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const typed = event.currentTarget.value
      setText(typed)
      submitted.current = null
      onTextChange()
      onDraft?.(parse(typed))
    },
    onBlur: () => commit('pointer'),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault()
        commit('keyboard')
      } else if (event.key === 'Escape') {
        event.preventDefault()
        cancelled.current = true
        onCancel('keyboard')
      }
    },
  }
}

/** Empty or blank text is no value. */
const longTextValue = (text: string) => (text.trim() ? text : null)

export interface LongTextEditorProps {
  initialText: string
  /** Text typed to start the edit, which replaces the value's text. */
  seed?: string
  /** Empty or blank text commits as null. */
  onCommit: (value: string | null, end: EditEnd) => void
  onCancel: (end: EditEnd) => void
  /** The value the text typed so far commits as, as it is typed. */
  onDraft?: (value: string | null) => void
  name: AccessibleName
  describedBy?: string
  error?: boolean
}

/**
 * A textarea for long text: in place of the value, as tall as the field and scrolling, or in the
 * larger box. Enter starts a new line, so Ctrl or Cmd+Enter and blur commit; Escape restores the
 * previous text.
 */
export function LongTextEditor({
  initialText,
  seed,
  onCommit,
  onCancel,
  onDraft,
  name,
  describedBy,
  error,
}: LongTextEditorProps) {
  const [text, setText] = useState(seed ?? initialText)
  useSeedDraft(seed, (typed) => onDraft?.(longTextValue(typed)))
  // Escape and Ctrl+Enter unmount the textarea; the guard keeps a late blur from acting again.
  const ended = useRef(false)

  function commit(end: EditEnd) {
    if (ended.current) return
    ended.current = true
    onCommit(longTextValue(text), end)
  }

  return (
    <div className={styles.editor}>
      <Textarea
        className={styles.longText}
        value={text}
        {...name}
        aria-invalid={error || undefined}
        aria-describedby={describedBy}
        autoFocus
        // The caret goes to the end, where text is usually added.
        onFocus={(event) => event.currentTarget.setSelectionRange(text.length, text.length)}
        onChange={(event) => {
          const typed = event.currentTarget.value
          setText(typed)
          onDraft?.(longTextValue(typed))
        }}
        onBlur={() => commit('pointer')}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault()
            commit('keyboard')
          } else if (event.key === 'Escape') {
            event.preventDefault()
            ended.current = true
            onCancel('keyboard')
          }
        }}
      />
    </div>
  )
}
