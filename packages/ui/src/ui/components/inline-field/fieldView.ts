import type { Annotation, InlineFieldProps } from './types'

/** The annotation intents, strongest first. */
export const annotationIntents = ['danger', 'warning', 'info', 'success'] as const

/** What the field's parts need to know to show its state and name it. */
export function fieldView(props: InlineFieldProps, error: string | undefined, labelId: string) {
  const { annotations = [], label, readOnly } = props
  const errorId = `${labelId}-error`
  const markedId = `${labelId}-marked`
  const notesId = `${labelId}-notes`
  const marked = annotations.filter((a) => (a.placement ?? 'marker') === 'marker' && a.message)
  const notes = annotations.filter(
    (a) => a.placement === 'below' && (a.message || a.actions?.length),
  )
  const canExpand = props.type === 'longText' && !readOnly
  return {
    annotations,
    error,
    labelId,
    errorId,
    markedId,
    notesId,
    valueId: `${labelId}-value`,
    marked,
    notes,
    canExpand,
    // The field's look: an error wins over a value to check, which wins over a hint.
    status: error ? 'error' : strongestIntent(annotations),
    hasMarker: Boolean(error) || marked.length > 0,
    endButtons: annotations.filter((a) => a.adornmentAction).length + (canExpand ? 1 : 0),
    // The label names the field, or aria-label without one. Either replaces a button's own text,
    // so the display button is described by its value.
    name: label ? { 'aria-labelledby': labelId } : { 'aria-label': props['aria-label'] },
    // Both the display and the editor point at the messages, so they are read with the field.
    describedBy:
      [error && errorId, marked.length > 0 && markedId, notes.length > 0 && notesId]
        .filter(Boolean)
        .join(' ') || undefined,
  }
}

export type FieldView = ReturnType<typeof fieldView>

export function strongestIntent(annotations: readonly Annotation[]) {
  return annotationIntents.find((i) => annotations.some((a) => a.intent === i))
}
