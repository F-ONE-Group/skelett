import { use, useEffect } from 'react'
import type { ComponentPropsWithoutRef } from 'react'
import { useFormContext } from '../contexts'
import { FormMessagesContext } from '../messages'
import { showRecordIssues } from './issues'
import type { Issue } from './issues'
import { submitForm } from './submit'

export type FormProps = Omit<ComponentPropsWithoutRef<'form'>, 'onSubmit' | 'noValidate'> & {
  /**
   * The issues the record was loaded with, such as a declaration's that an authority refused,
   * at their places in the form's values. They show on their fields as a rejected save's do,
   * until each field changes, and show again whenever they change, such as with a save's answer.
   */
  issues?: readonly Issue[]
}

/**
 * The form's element. Fields inside are found here to focus the first one that needs fixing.
 * Validation is the form's own, so the browser's is off.
 */
export function Form({ issues, children, ...props }: FormProps) {
  const form = useFormContext()
  const { saveFailed } = use(FormMessagesContext).formActions
  // Compared by content, so issues built anew on each render don't undo a change clearing them.
  const shownIssues = issues && JSON.stringify(issues)
  useEffect(() => {
    if (shownIssues !== undefined) showRecordIssues(form, JSON.parse(shownIssues) as Issue[])
  }, [form, shownIssues])
  return (
    <form
      {...props}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void submitForm(form, event.currentTarget, saveFailed)
      }}
    >
      {children}
    </form>
  )
}
