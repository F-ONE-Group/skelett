import type { ReactNode } from 'react'
import type { Intent } from '../intent'
import type { CreateOption, SearchOptions, SelectOption } from './SelectEditor'

export type BadgeOption = {
  value: string
  label: string
  intent?: Intent
}

/**
 * A note on a field that never blocks saving, such as a value to check or where a value came
 * from. Forms derive them from their values (Annotate in skelett/form); rules that must hold
 * are validators, and their errors win the field's look.
 */
export interface Annotation {
  /**
   * Tints the field: danger for a value that contradicts what is known of it, such as a rule it
   * breaks, warning for a value to check, info for a hint, success for a value known to be
   * right, such as one a rule confirms. Omit for a decoration. Unlike an error, danger never
   * blocks saving.
   */
  intent?: 'danger' | 'warning' | 'info' | 'success'
  message?: string
  /**
   * Where the message shows: in the tooltip of a marker icon at the field's end, on a line
   * below the value together with the actions, or nowhere, when the page shows it itself.
   * @default 'marker'
   */
  placement?: 'marker' | 'below' | 'none'
  /** Offered on the line below, such as "Use agreed rate" setting a suggested value. */
  actions?: AnnotationAction[]
  /**
   * A small visual on the value line, such as confidence bars or a country code. It takes its
   * space from the value, never widening the field, and hides while the field edits. It sits
   * inside the field's button, so keep it non-interactive.
   */
  adornment?: ReactNode
  /** @default 'start' */
  side?: 'start' | 'end'
  /**
   * Makes the adornment a button that runs the action, such as opening a dialog to review
   * where the value came from. It then sits at the field's end beside the marker, outside the
   * field's own button, and stays while the field edits; side does not apply. Keep the
   * adornment an icon: the label names the button and shows in its tooltip.
   */
  adornmentAction?: AnnotationAction
}

export interface AnnotationAction {
  label: string
  onAction: () => void
}

/**
 * A field that is edited says what a change does. One that only shows its value has no edit
 * mode, and need not.
 */
type Changes<Change> =
  | { readOnly?: false; onValueChange: Change }
  | { /** Shows the value without an edit mode. */ readOnly: true; onValueChange?: Change }

type Typed<Type extends string, Value, Extra = object> = {
  type: Type
  value: Value | null
} & Extra &
  /** Called once per committed edit, not per keystroke; null clears the value. */
  Changes<(value: Value | null) => void>

/** A value written as text, which what follows the field can follow as it is typed. */
type Written<Type extends string, Value, Extra = object> = Typed<
  Type,
  Value,
  {
    /**
     * Called as text is typed, with the value it would commit: null for none, and undefined for
     * text that does not parse, such as "12a" for a number. Called with the value again when the
     * edit is cancelled. For what follows the field as it is typed, such as a step's Next that
     * waits for a required field. The value changes only through onValueChange.
     */
    onDraftChange?: (value: Value | null | undefined) => void
  } & Extra
>

interface CommonProps {
  /**
   * A caption at the top of the field's frame. Without one, the field is a single line, for
   * rows where a column header or the surrounding text names the value. Keep it short text,
   * with at most a small mark beside it.
   */
  label?: ReactNode
  /** Accessible name when there is no visible label, so the field and its editor are named. */
  'aria-label'?: string
  /**
   * Width of the field, any CSS length. Without it the field is 14rem wide, or as wide as its
   * column in a Row. Long values truncate with an ellipsis and show in full on hover;
   * badges wrap onto further lines.
   */
  width?: string
  /**
   * BCP 47 locale for formatting and the calendar. Overrides the app locale from useLocale();
   * leave it unset in application code.
   */
  locale?: string
  /** Shown when the value is empty. @default '—' */
  placeholder?: string
  /**
   * An error to show, such as a failed validation rule or a server issue: the field gets a red
   * border and an error icon, and the message stands on a line below the value, readable without
   * hovering, at any width. It is announced as it appears and marks the field invalid.
   */
  error?: string
  /**
   * Notes that do not block saving, such as a value to check. An error wins the field's look and
   * stands below the value; the marker's tooltip lists the annotations' messages.
   */
  annotations?: readonly Annotation[]
  /** Called when an edit ends, committed or not, so a form can mark the field touched. */
  onBlur?: () => void
  /**
   * Reports text that does not parse, such as "abc" for a number, and null once it is fixed or
   * the edit ends. The value is unchanged meanwhile, so a form can hold off saving.
   */
  onParseErrorChange?: (message: string | null) => void
  /**
   * Identifies the field in the DOM (data-name), so a form can find and focus it. A field
   * editing several form fields as one value lists their names, separated by spaces.
   */
  name?: string
  disabled?: boolean
  className?: string
}

export type InlineFieldProps = CommonProps &
  (
    | Written<
        'string',
        string,
        {
          /**
           * Shows the value as other text, such as a rate as the price it comes to; editing
           * starts from the value itself.
           */
          display?: (value: string) => string
        }
      >
    /**
     * Text nobody should read over a shoulder, such as a password: it shows as dots, and is
     * typed into a password input, which the browser may fill and offer to keep.
     */
    | Written<
        'secret',
        string,
        {
          /** What the browser fills it with. @default 'current-password' */
          autoComplete?: 'current-password' | 'new-password'
        }
      >
    /**
     * Multi-line text, such as instructions, keeping its line breaks. The field is always lines
     * lines tall: the value shows up to them, with an ellipsis, and edits in place, scrolling.
     * A button at the end, or Shift+F2, edits it in a larger box instead.
     */
    | Written<'longText', string, { /** @default 3 */ lines?: number }>
    | Written<'currency', string, { currency: string }>
    | Written<'decimal', string, { /** @default 2 */ fractionDigits?: number }>
    | Written<'integer', number>
    /**
     * Typed as the locale writes dates, what is left out filled in from today: "3.11" is
     * 3 November this year. See parseDateText.
     */
    | Written<'date', string>
    /** Typed on the 24-hour clock, the minutes 00 when left out: "8" is 08:00. */
    | Written<'time', string>
    /** A date and a time, typed a space apart: "3.11 8". */
    | Written<
        'dateTime',
        string,
        {
          /**
           * An IANA time zone, such as "Europe/London": the value is typed, picked and shown as
           * its clocks show it, with the zone's name for the time of year, and is still an exact
           * instant. Without it, the browser's own. A time its clocks skip as they go forward does
           * not parse; one they show twice as they go back is the first. Say on the label whose
           * time it is.
           */
          timeZone?: string
        }
      >
    /** One option from a list, stored as its value, such as a customer's id. */
    | Typed<'select', string, SelectProps>
    /** Several options from a list, stored as their values in list order of picking. */
    | Typed<'multiSelect', string[], SelectProps>
    | ({
        /**
         * One or more boolean attributes, each shown as a badge that toggles on click. Badges
         * edit directly: there is no edit mode, and every click commits the whole record.
         */
        type: 'badges'
        /** Keyed by BadgeOption.value; a missing key counts as false. */
        value: Record<string, boolean>
        /** The attributes to show, in display order. */
        options: BadgeOption[]
      } & Changes<(value: Record<string, boolean>) => void>)
  )

export type BadgesFieldProps = Extract<InlineFieldProps, { type: 'badges' }>

/** A field showing a value, which is every field but badges. */
export type ValueFieldProps = Exclude<InlineFieldProps, { type: 'badges' }>

interface SelectProps {
  /** The choices; filter by label and description as you type. Two lines show with description. */
  options: SelectOption[]
  /**
   * For a list too long to hold whole: finds the choices for the typed text, the first ones for
   * none, once typing pauses. The list shows them as found, unfiltered. options then holds only
   * what the field needs to show its value: an option picked from a search is kept by the field
   * itself until options include it.
   */
  onSearch?: SearchOptions
  /**
   * Offers "Create" for typed text that matches no option exactly. The new option is selected,
   * and shown even before options include it.
   */
  onCreate?: CreateOption
}
