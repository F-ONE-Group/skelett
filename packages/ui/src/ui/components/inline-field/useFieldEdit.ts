import { useState } from 'react'
import type { EditEnd } from './Editors'
import type { FieldView } from './fieldView'
import type { InlineFieldProps } from './types'

/** Whether the field is editing, and how the edit started and ended. */
export function useFieldEdit(props: InlineFieldProps) {
  const [editing, setEditing] = useState(false)
  // The text typed to start the edit, which replaces the value in the editor.
  const [seed, setSeed] = useState<string | undefined>(undefined)
  // After Enter or Escape the remounted display button takes focus back, once; after a click
  // away focus stays where the pointer put it. Popovers return focus to their trigger themselves.
  const [refocus, setRefocus] = useState(false)
  const [parseError, setLocalParseError] = useState<string | null>(null)

  function setParseError(message: string | null) {
    if (message === parseError) return
    setLocalParseError(message)
    props.onParseErrorChange?.(message)
  }

  function edit(typed?: string) {
    setRefocus(false)
    setSeed(typed)
    setEditing(true)
  }

  function finish(end: EditEnd) {
    setParseError(null)
    setRefocus(end === 'keyboard')
    setEditing(false)
    props.onBlur?.()
  }

  function commit(value: unknown, end: EditEnd) {
    ;(props.onValueChange as (value: unknown) => void)(value)
    finish(end)
  }

  return { editing, seed, refocus, setRefocus, parseError, setParseError, edit, finish, commit }
}

export type FieldEdit = ReturnType<typeof useFieldEdit>

/** What most of the field's parts are given: its props, its state as shown, and its edit. */
export interface FieldParts<Field extends InlineFieldProps = InlineFieldProps> {
  field: Field
  view: FieldView
  edit: FieldEdit
}
