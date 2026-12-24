import { use } from 'react'
import type { RefObject } from 'react'
import { CheckIcon, CircleAlertIcon, ExpandIcon, InfoIcon, TriangleAlertIcon } from '../Icons'
import { ComponentMessagesContext } from '../messages'
import { Popover, PopoverContent, PopoverTrigger } from '../popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '../tooltip'
import { LongTextEditor } from './Editors'
import type { EditEnd } from './Editors'
import { strongestIntent } from './fieldView'
import type { FieldView } from './fieldView'
import type { FieldEdit, FieldParts } from './useFieldEdit'
import styles from './InlineField.module.css'

/** The marker's messages show on hover, and while the field has keyboard focus. */
export interface MarkerVisibility {
  hovered: boolean
  setHovered: (hovered: boolean) => void
  focusVisible: boolean
  setFocusVisible: (focusVisible: boolean) => void
}

const markerIcons = {
  danger: CircleAlertIcon,
  warning: TriangleAlertIcon,
  info: InfoIcon,
  success: CheckIcon,
}

function FieldMarker({ view, visibility }: { view: FieldView; visibility: MarkerVisibility }) {
  const { error, marked } = view
  const { hovered, setHovered, focusVisible, setFocusVisible } = visibility
  const intent = error ? 'danger' : strongestIntent(marked)
  const Icon = markerIcons[intent ?? 'info']
  // The error stands below the value, so the tooltip carries only the annotations' messages.
  const messages = marked.map((a) => a.message)
  if (messages.length === 0) {
    return (
      <span className={styles.marker} data-intent={intent}>
        <Icon />
      </span>
    )
  }
  return (
    <Tooltip
      open={hovered || focusVisible}
      onOpenChange={(open, details) => {
        setHovered(open)
        // Escape dismisses it even while the field keeps focus.
        if (!open && details.reason === 'escape-key') setFocusVisible(false)
      }}
    >
      <TooltipTrigger
        render={<span className={styles.marker} data-intent={intent} data-messages="" />}
      >
        <Icon />
      </TooltipTrigger>
      <TooltipContent>
        {messages.map((message, index) => (
          <span key={index} className={styles.markerMessage}>
            {message}
          </span>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}

/** The larger box for long text, and where it hands focus back to. */
export interface FieldExpansion {
  expanded: boolean
  /** How often it has opened. */
  opening: number
  expand: () => void
  setExpanded: (expanded: boolean) => void
  rootRef: RefObject<HTMLDivElement | null>
  displayRef: RefObject<HTMLButtonElement | null>
}

interface ExpandButtonProps extends FieldExpansion {
  initialText: string
  disabled?: boolean
  view: FieldView
  edit: FieldEdit
}

/**
 * Long text offers the larger box at the end, before the annotations' buttons. The editor
 * inside ends it, as it commits on blur, so the popover only opens by itself.
 */
function ExpandButton(props: ExpandButtonProps) {
  const { initialText, disabled, view, edit, expanded, opening, expand, setExpanded } = props
  const { rootRef, displayRef } = props
  const expandLabel = use(ComponentMessagesContext).inlineField.expand

  function endExpanded(end: EditEnd, action: () => void) {
    if (end === 'keyboard') displayRef.current?.focus()
    setExpanded(false)
    action()
  }

  return (
    <Popover open={expanded} onOpenChange={(open) => open && expand()}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              disabled={disabled}
              // Off the tab order, so each field stays one stop; Shift+F2 opens it.
              tabIndex={-1}
              aria-label={expandLabel}
              className={styles.adornmentAction}
            />
          }
        >
          <ExpandIcon />
        </TooltipTrigger>
        <TooltipContent>{expandLabel}</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" anchor={rootRef} className={styles.popover} finalFocus={false}>
        {/* Opened again while it closes, the popup is still there: a new editor takes the
            current text, where the old one has ended and would never close it. */}
        <LongTextEditor
          key={opening}
          initialText={initialText}
          onCommit={(value, end) => endExpanded(end, () => edit.commit(value, end))}
          onCancel={(end) => endExpanded(end, () => edit.cancel(end))}
          onDraft={edit.draft}
          name={view.name}
          error={Boolean(view.error)}
        />
      </PopoverContent>
    </Popover>
  )
}

interface FieldEndProps extends FieldParts {
  visibility: MarkerVisibility
  expansion: FieldExpansion
}

/** The end slot: the larger box's button, the annotations' buttons, then the marker. */
export function FieldEnd({ field, view, edit, visibility, expansion }: FieldEndProps) {
  if (!view.hasMarker && view.endButtons === 0) return null
  return (
    <span className={styles.status}>
      {field.type === 'longText' && view.canExpand && (
        <ExpandButton
          {...expansion}
          initialText={field.value ?? ''}
          disabled={field.disabled}
          view={view}
          edit={edit}
        />
      )}
      {view.annotations.map(({ adornment, adornmentAction, intent }, index) =>
        adornmentAction ? (
          <Tooltip key={index}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  className={styles.adornmentAction}
                  data-intent={intent}
                  aria-label={adornmentAction.label}
                  disabled={field.disabled || field.readOnly}
                  onClick={adornmentAction.onAction}
                />
              }
            >
              {adornment}
            </TooltipTrigger>
            <TooltipContent>{adornmentAction.label}</TooltipContent>
          </Tooltip>
        ) : null,
      )}
      {view.hasMarker && <FieldMarker view={view} visibility={visibility} />}
    </span>
  )
}
