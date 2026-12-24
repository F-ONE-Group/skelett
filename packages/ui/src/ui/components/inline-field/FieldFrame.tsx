import type { CSSProperties, ReactNode, RefObject } from 'react'
import type { FieldView } from './fieldView'
import type { InlineFieldProps } from './types'
import type { FieldParts } from './useFieldEdit'
import styles from './InlineField.module.css'

function frameStyle(field: InlineFieldProps, endButtons: number): CSSProperties {
  return {
    ...(field.width && { inlineSize: field.width }),
    // The end slot's room depends on how many buttons it holds.
    ...(endButtons > 0 && { ['--_adornment-actions' as string]: endButtons }),
    ...(field.type === 'longText' && { ['--_lines' as string]: field.lines ?? 3 }),
  }
}

function FieldNotes({ field, view }: { field: InlineFieldProps; view: FieldView }) {
  return (
    <div id={view.notesId} className={styles.notes}>
      {view.notes.map((note, index) => (
        <p key={index} className={styles.note} data-intent={note.intent}>
          {note.message}
          {note.actions?.map((action) => (
            <button
              key={action.label}
              type="button"
              className={styles.noteAction}
              disabled={field.disabled || field.readOnly}
              onClick={action.onAction}
            >
              {action.label}
            </button>
          ))}
        </p>
      ))}
    </div>
  )
}

interface FieldFrameProps extends FieldParts {
  rootRef: RefObject<HTMLDivElement | null>
  end: ReactNode
  onBoxFocus: (target: HTMLElement) => void
  onBoxBlur: () => void
  children: ReactNode
}

/** The frame around the value: its label, the box with the value and the end slot, and notes. */
export function FieldFrame(props: FieldFrameProps) {
  const { field, view, edit, rootRef, end, onBoxFocus, onBoxBlur, children } = props
  const { className, label, readOnly, disabled, name, type } = field
  return (
    <div
      ref={rootRef}
      className={className ? `${styles.root} ${className}` : styles.root}
      style={frameStyle(field, view.endButtons)}
      data-type={type}
      data-name={name}
      data-labelled={label ? '' : undefined}
      data-editing={edit.editing || undefined}
      data-readonly={readOnly || undefined}
      data-disabled={disabled || undefined}
      data-status={view.status}
      data-marker={view.hasMarker ? '' : undefined}
      data-adornment-actions={view.endButtons > 0 ? '' : undefined}
    >
      {label && (
        <span id={view.labelId} className={styles.label}>
          {label}
        </span>
      )}
      <div className={styles.box} onFocus={(event) => onBoxFocus(event.target)} onBlur={onBoxBlur}>
        {children}
        {end}
      </div>
      {/* Printed below the value, as hovering is not there to read it on a phone, and
          announced as it appears. Always there, empty without an error, so a reader hears it. */}
      <span id={view.errorId} role="alert" className={styles.error}>
        {view.error}
      </span>
      {view.notes.length > 0 && <FieldNotes field={field} view={view} />}
      {/* Annotations are read with the field rather than announced as they change. */}
      {view.marked.length > 0 && (
        <span id={view.markedId} className={styles.visuallyHidden}>
          {view.marked.map((a, index) => (
            <span key={index}>{a.message} </span>
          ))}
        </span>
      )}
    </div>
  )
}
