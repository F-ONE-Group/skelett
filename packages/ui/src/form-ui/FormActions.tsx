import { useSelector } from '@tanstack/react-form'
import { use } from 'react'
import { Button } from '../ui/components/button'
import { Spinner } from '../ui/components/spinner'
import { SplitButton } from '../ui/components/split-button'
import type { SplitButtonOption } from '../ui/components/split-button'
import { useFormContext } from '../form/contexts'
import { firstMessage, FormMessagesContext } from '../form/messages'
import { showRecordIssues } from '../form/save/issues'
import { submitForm } from '../form/save/submit'
import styles from './FormActions.module.css'

/**
 * Several ways to save, such as accepted or as a draft: Save says the one chosen and can be
 * switched to another. Which one is chosen is the form's to keep, usually as a field's value,
 * so that saving sends it.
 */
export interface SaveChoice<Value extends string = string> {
  /** Accessible name of the control that switches Save, such as "How to save". */
  label: string
  /** The ways to save, each with what Save says for it; the usual one first. */
  options: readonly [SplitButtonOption<Value>, ...SplitButtonOption<Value>[]]
  value: Value
  onValueChange: (value: Value) => void
}

export interface FormActionsProps<Value extends string = string> {
  /**
   * What Save says, unless saveChoice's options say it.
   * @default the messages' formActions.save: 'Save'
   */
  saveLabel?: string
  /** Offers several ways to save, as a button that is switched between them. */
  saveChoice?: SaveChoice<Value>
  /**
   * The record is not stored yet, such as one proposed from a message: it saves as it is, so
   * Save is there before any change. Discard still waits for one.
   */
  isNew?: boolean
  /**
   * The form is something done, such as signing in, and not a record's values: Save is all it
   * offers, there from the start, with no Discard and no word of unsaved changes.
   */
  action?: boolean
}

/**
 * Save and Discard for the surrounding form. They are there once there is something to save or
 * to discard: while the form equals its loaded values it shows neither, except Save for a new
 * record. Unsaved changes are announced, and form-wide errors, such as a server rejection
 * without a field, show beside the buttons.
 */
export function FormActions<Value extends string = string>({
  saveLabel,
  saveChoice,
  isNew = false,
  action = false,
}: FormActionsProps<Value>) {
  const messages = use(FormMessagesContext).formActions
  const form = useFormContext()
  const changed = useSelector(form.store, (state) => !state.isDefaultValue)
  const submitting = useSelector(form.store, (state) => state.isSubmitting)
  const formError = useSelector(form.store, (state) => firstMessage(state.errors))
  const saveShown = changed || isNew || action
  const said = formError ?? (changed && !action ? messages.unsavedChanges : null)
  const save = (button: HTMLElement) =>
    void submitForm(form, button.closest('form') ?? document, messages.saveFailed)

  return (
    <div
      className={styles.root}
      // With nothing to show it takes no room, and still announces what comes.
      data-empty={!saveShown && !said ? '' : undefined}
    >
      <p className={styles.status} role="status">
        {formError ? <span className={styles.error}>{formError}</span> : said}
      </p>
      {!action && changed && (
        <Button
          variant="ghost"
          intent="neutral"
          disabled={submitting}
          onClick={() => {
            form.reset()
            // Back to the record as loaded, with its issues.
            showRecordIssues(form)
          }}
        >
          {messages.discard}
        </Button>
      )}
      {!saveShown ? null : saveChoice ? (
        <SplitButton
          options={saveChoice.options}
          value={saveChoice.value}
          onValueChange={saveChoice.onValueChange}
          switchLabel={saveChoice.label}
          disabled={!changed && !isNew}
          loading={submitting}
          onClick={(_, event) => save(event.currentTarget)}
        />
      ) : (
        <Button loading={submitting} onClick={(event) => save(event.currentTarget)}>
          {submitting && <Spinner data-icon="inline-start" />}
          {saveLabel ?? messages.save}
        </Button>
      )}
    </div>
  )
}
