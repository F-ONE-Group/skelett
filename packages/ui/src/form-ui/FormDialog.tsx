import { useSelector } from '@tanstack/react-form'
import { use, useState } from 'react'
import type { ReactNode } from 'react'
import { AfterActionContext } from '../ui/components/action-group'
import { Button } from '../ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/components/dialog'
import { Notice } from '../ui/components/notice'
import { Spinner } from '../ui/components/spinner'
import { useToast } from '../ui/components/toast'
import { useFormContext } from '../form/contexts'
import { firstMessage, FormMessagesContext } from '../form/messages'
import { submitForm } from '../form/save/submit'
import styles from './FormDialog.module.css'

export interface FormDialogProps {
  /** What is done here, as the dialog's heading: "Invite a person". */
  title: ReactNode
  /** What doing it means, in a line or two. */
  description?: ReactNode
  /** The button that sends the form, saying what it does: "Send invitation". */
  submitLabel: string
  /** The button that leaves without sending. @default the messages' formDialog.cancel: 'Cancel' */
  cancelLabel?: string
  /**
   * Said in a toast once it is done: for what the page does not show by itself, such as that a
   * mail was sent.
   */
  done?: string
  /** lg for a wide form, such as a table of rates. @default 'default' */
  size?: 'default' | 'lg'
  /** What else is done here, before the form's own buttons: an ActionButton that removes. */
  actions?: ReactNode
  /** Closes the dialog: called on Cancel, and once the form is sent. */
  onClose: () => void
  /** The form's fields. */
  children?: ReactNode
}

/**
 * A short task of its own as the surrounding form in a dialog: a few fields, started from a
 * button and done in a moment, such as inviting a person or adding a rate. A longer task, or
 * one where the page behind stays in use, opens in a Sheet; fields saved with the record stay
 * inline on its page.
 *
 * It is the form's element too, so Enter in a field sends it. What was refused shows on its
 * fields, and what belongs to no field above the buttons; the dialog stays open to put it
 * right. Once sent, the page is read again where the app says how (see AfterActionContext),
 * done is said, and the dialog closes. From sending it until then the dialog cannot be closed
 * or sent again.
 *
 * Mount it while it is open, in a component of its own that makes the form, so each opening
 * starts a fresh one.
 */
export function FormDialog({
  title,
  description,
  submitLabel,
  cancelLabel,
  done,
  size,
  actions,
  onClose,
  children,
}: FormDialogProps) {
  const messages = use(FormMessagesContext)
  const afterAction = use(AfterActionContext)
  const toast = useToast()
  const form = useFormContext()
  const submitting = useSelector(form.store, (state) => state.isSubmitting)
  const formError = useSelector(form.store, (state) => firstMessage(state.errors))

  // From the click until the dialog closes: the form being sent, then the page being read again.
  const [sending, setSending] = useState(false)
  const busy = sending || submitting

  const submit = async (element: HTMLFormElement) => {
    if (busy) return
    setSending(true)
    try {
      if (!(await submitForm(form, element, messages.formActions.saveFailed))) return
      try {
        await afterAction?.()
      } finally {
        // Sent it is, whatever became of reading the page again, which a page that could not
        // be read says itself.
        if (done) toast.add({ title: done, intent: 'success' })
        onClose()
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent size={size}>
        <form
          noValidate
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            // A form inside this one, were there one, sends itself alone.
            event.stopPropagation()
            void submit(event.currentTarget)
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
          {formError && <Notice intent="danger" title={formError} />}
          <DialogFooter>
            {actions}
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              {cancelLabel ?? messages.formDialog.cancel}
            </Button>
            <Button type="submit" loading={busy}>
              {busy && <Spinner data-icon="inline-start" />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
