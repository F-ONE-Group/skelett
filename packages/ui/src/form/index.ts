/*
 * Skelett's form state on TanStack Form, with no UI of its own: form-ui/ builds the components.
 *
 * Saving goes through submitForm (FormActions, or submitting form.Form): it ends an open edit,
 * holds off while text does not parse, puts a rejected save's issues on the fields and focuses
 * the first field to fix. A record loaded with issues, such as one an authority refused, passes
 * them to form.Form, which shows them the same way. Form values that match the request bodies let issue paths land on
 * the fields. onSubmit then calls formApi.reset() with the saved values and makes them the
 * defaultValues passed to the hook, kept in state: the hook applies defaultValues on every
 * render, so after a reset alone the form would show the loaded values again.
 *
 * Load before mounting: render the form once its record is there, keyed by the record's id, so
 * defaultValues start as the loaded values and another record starts a fresh form.
 */

export { fieldContext, formContext, useFieldContext, useFormContext } from './contexts'
export type { FormRules } from './rules'
export type { FormProps } from './save/Form'
export type { Issue, IssuePath, IssueReport } from './save/issues'
export { UnsavedChangesContext, useUnsavedChanges } from './unsaved-changes/useUnsavedChanges'
