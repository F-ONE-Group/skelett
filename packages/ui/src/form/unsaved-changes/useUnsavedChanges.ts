import { useSelector } from '@tanstack/react-form'
import { createContext } from 'react'
import { useFormContext } from '../contexts'

/**
 * Hears that a form on the page holds unsaved changes, and by the function it returns that it no
 * longer does: provided by what frames the page and marks it, such as its tab. An app's guard
 * tells it, next to blocking its router.
 */
export const UnsavedChangesContext = createContext<(() => () => void) | null>(null)

/**
 * Whether leaving now would lose changes: the surrounding form differs from its loaded values,
 * also while a save is on its way, as it may still be rejected. A guard hands it to its router
 * to block navigation; the form's own navigation after saving should skip that guard.
 */
export function useUnsavedChanges(): boolean {
  const form = useFormContext()
  return useSelector(form.store, (state) => !state.isDefaultValue)
}
