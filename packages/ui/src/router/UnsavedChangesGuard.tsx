import { useSelector } from '@tanstack/react-form'
import { useBlocker } from '@tanstack/react-router'
import { use, useEffect } from 'react'
import { useFormContext } from '../form/contexts'
import { UnsavedChangesContext, useUnsavedChanges } from '../form/unsaved-changes/useUnsavedChanges'
import { UnsavedChangesDialog } from '../form-ui/UnsavedChangesDialog'

/**
 * Asks before the router leaves a page whose form has unsaved changes, with Skelett's dialog.
 * Leaving during a save waits for it: the navigation goes ahead once the save succeeds, and the
 * dialog asks if it fails. What frames the page, such as a workspace's tab, is told that the
 * page holds unsaved changes where it listens (see UnsavedChangesContext), and asks itself
 * before the page is closed; without such a frame, the browser asks before the tab is closed or
 * reloaded.
 *
 * An app gives it to createAppForm as a form component, and renders it once inside a record's
 * form: <form.UnsavedChangesGuard />. The form's own navigation after saving, such as to a new
 * record's page, passes ignoreBlocker.
 */
export function UnsavedChangesGuard() {
  const unsaved = useUnsavedChanges()
  const form = useFormContext()
  const saving = useSelector(form.store, (state) => state.isSubmitting)
  const holdFrame = use(UnsavedChangesContext)
  const blocker = useBlocker({
    shouldBlockFn: () => unsaved,
    enableBeforeUnload: () => unsaved && !holdFrame,
    withResolver: true,
  })
  const { status, proceed, reset } = blocker

  useEffect(() => {
    if (unsaved) return holdFrame?.()
  }, [unsaved, holdFrame])

  useEffect(() => {
    if (status === 'blocked' && !saving && !unsaved) proceed?.()
  }, [status, saving, unsaved, proceed])

  return (
    <UnsavedChangesDialog
      open={status === 'blocked' && !saving && unsaved}
      onKeepEditing={() => reset?.()}
      onDiscard={() => proceed?.()}
    />
  )
}
