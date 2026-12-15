import { Form } from '../form/save/Form'
import { Annotate } from './Annotate'
import { FieldError } from './FieldError'
import { FormActions } from './FormActions'
import { FormInlineField, FormJoinedField } from './FormInlineField'

/*
 * Skelett's form components, built from form/ and UI components. An app builds its form hook from
 * these parts and adds its own bound components, such as a guard tied to its router:
 *
 *   export const { useAppForm, withForm } = createFormHook({
 *     fieldContext,
 *     formContext,
 *     fieldComponents,
 *     formComponents: { ...formComponents, UnsavedChangesGuard },
 *   })
 *
 * Inside <form.AppField name="…">, field.InlineField edits that field and field.FieldError shows
 * a field's error as text, such as a list's. Inside <form.AppForm>, form.JoinedField edits
 * several fields as one value, such as a party and its place, form.Form is the
 * element around the fields, form.FormActions offers Save and Discard, and form.Annotate
 * annotates fields from a rules function. Validators may be functions or Standard Schemas
 * (Zod, Valibot).
 */

/** Components bound to a form field: field.InlineField and field.FieldError. */
export const fieldComponents = { InlineField: FormInlineField, FieldError }

/** Components bound to the form: form.Form, form.FormActions, form.JoinedField, form.Annotate. */
export const formComponents = { Form, FormActions, JoinedField: FormJoinedField, Annotate }

export { useAnnotations } from './annotations'
export type { AnnotateProps } from './Annotate'
export type { Annotations } from './annotations'
export type { FormInlineFieldProps, FormJoinedFieldProps } from './FormInlineField'
export type { FormActionsProps, SaveChoice } from './FormActions'
export { UnsavedChangesDialog } from './UnsavedChangesDialog'
export type { UnsavedChangesDialogProps } from './UnsavedChangesDialog'
