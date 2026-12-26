import { useSelector } from '@tanstack/react-form'
import type { ReactNode } from 'react'
import { useFormContext } from '../form/contexts'
import { firstMessage } from '../form/messages'
import { Button } from '../ui/components/button'
import { Notice } from '../ui/components/notice'
import { Spinner } from '../ui/components/spinner'

export interface FormSubmitProps {
  /** What sending the form does: "Give power of attorney". */
  children: ReactNode
  /** While the form cannot be sent yet, for a reason the page shows. */
  disabled?: boolean
}

/**
 * The surrounding form's button, for a form done once and not saved again, such as a step of a
 * flow: it sends the form, which Enter in a field does too, and waits while it is sent. A
 * record's form is saved by form.FormActions, and a dialog's by form.Dialog.
 */
export function FormSubmit({ children, disabled }: FormSubmitProps) {
  const form = useFormContext()
  const submitting = useSelector(form.store, (state) => state.isSubmitting)
  return (
    <Button type="submit" loading={submitting} disabled={disabled}>
      {submitting && <Spinner data-icon="inline-start" />}
      {children}
    </Button>
  )
}

/**
 * What was refused of the surrounding form that is of no field, as a notice where it is put,
 * and nothing while there is none: beside form.SubmitButton, under the fields. A field's own
 * shows on the field.
 */
export function FormError() {
  const form = useFormContext()
  const message = useSelector(form.store, (state) => firstMessage(state.errors))
  return message ? <Notice intent="danger" title={message} /> : null
}
