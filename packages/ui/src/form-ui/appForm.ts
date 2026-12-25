import { createFormHook } from '@tanstack/react-form'
import { use, useState } from 'react'
import type { ComponentType } from 'react'
import { fieldContext, formContext } from '../form/contexts'
import { FormMessagesContext } from '../form/messages'
import { recordErrors } from '../form/rules'
import type { FormRules } from '../form/rules'
import { Form } from '../form/save/Form'
import { Annotate } from './Annotate'
import { FieldError } from './FieldError'
import { FormActions } from './FormActions'
import { FormDialog } from './FormDialog'
import { FormInlineField, FormJoinedField } from './FormInlineField'

/** Components bound to a form field: field.InlineField and field.FieldError. */
export const fieldComponents = { InlineField: FormInlineField, FieldError }

/**
 * Components bound to the form: form.Form, form.FormActions, form.Dialog, form.JoinedField and
 * form.Annotate.
 */
export const formComponents = {
  Form,
  FormActions,
  Dialog: FormDialog,
  JoinedField: FormJoinedField,
  Annotate,
}

// TanStack's own bound for the components an app adds: each takes whatever props it declares.
// oxlint-disable-next-line typescript/no-explicit-any
type Components = Record<string, ComponentType<any>>

export interface RecordFormOptions<TRecord> {
  /** The record as loaded: the stored one, or a new one's draft. */
  initial: TRecord
  /**
   * The record's fields that must have a value before it is saved. One that is empty, with
   * nothing in it or spaces alone, says so in the messages' rules.required: 'Required'.
   */
  required?: readonly (keyof TRecord & string)[]
  /** What else must hold, reported on the field to fix by its name. */
  rules?: FormRules<TRecord>
  /**
   * Stores the record, and returns it as stored. A form done once, such as an invitation in a
   * dialog, returns nothing: what was sent is then what was stored.
   */
  save: (record: TRecord) => Promise<TRecord | void>
  /**
   * After a new record's first save, instead of resetting the form: such as going to the saved
   * record's page, which replaces this form.
   */
  onCreated?: (record: TRecord) => Promise<void>
}

/**
 * An app's forms: Skelett's form layer with the components the app adds to it, such as a guard
 * tied to its router. An app calls it once and builds every form from what it returns.
 *
 * useAppForm is the hook for any form, withForm and withFieldGroup make parts that several
 * forms share, such as an address, and useRecordForm is the form of one record saved whole.
 * Inside <form.AppField name="…">, field.InlineField edits that field and field.FieldError shows
 * a field's error as text, such as a list's. Inside <form.AppForm>, form.Form is the element
 * around the fields and form.FormActions offers Save and Discard, or form.Dialog is both for a
 * short form in a dialog; form.JoinedField edits several fields as one value and form.Annotate
 * annotates fields from a rules function. Validators may
 * be functions or Standard Schemas (Zod, Valibot).
 *
 * @example
 * export const { useAppForm, useRecordForm, withForm, withFieldGroup } = createAppForm({
 *   formComponents: { UnsavedChangesGuard },
 * })
 */
export function createAppForm<
  const TFieldComponents extends Components = Record<never, never>,
  const TFormComponents extends Components = Record<never, never>,
>(
  own: {
    /** Components bound to a field, beside Skelett's: field.TextField. */
    fieldComponents?: TFieldComponents
    /** Components bound to the form, beside Skelett's: form.UnsavedChangesGuard. */
    formComponents?: TFormComponents
  } = {},
) {
  const hook = createFormHook({
    fieldContext,
    formContext,
    fieldComponents: { ...fieldComponents, ...(own.fieldComponents as TFieldComponents) },
    formComponents: { ...formComponents, ...(own.formComponents as TFormComponents) },
  })

  /**
   * A form that edits one record and saves it whole: each save resets the form to the record as
   * stored and keeps that as what Discard goes back to. saved is the record as last stored, for
   * what the page shows of it, such as its title. storedApart takes values that were stored
   * outside the form, such as by a dialog that saves on its own, as saved, and keeps the form's
   * other changes.
   *
   * Load before mounting: render the form once its record is there, keyed by the record's id,
   * so another record starts a fresh form.
   */
  function useRecordForm<TRecord>({
    initial,
    required = [],
    rules,
    save,
    onCreated,
  }: RecordFormOptions<TRecord>) {
    const requiredMessage = use(FormMessagesContext).rules.required
    const [saved, setSaved] = useState(initial)
    const form = hook.useAppForm({
      defaultValues: saved,
      validators: {
        onChange: ({ value }) => recordErrors(value, required, requiredMessage, rules),
      },
      onSubmit: async ({ value, formApi }) => {
        const record = (await save(value)) ?? value
        if (onCreated) {
          await onCreated(record)
          return
        }
        formApi.reset(record)
        // The hook applies defaultValues on every render: after a reset alone, the form would
        // show the loaded values again.
        setSaved(record)
      },
    })
    const storedApart = (stored: Partial<TRecord>) => {
      const record = { ...form.options.defaultValues, ...stored } as TRecord
      // The defaults move first: a field compares its value with them as the value is set.
      form.update({ ...form.options, defaultValues: record })
      setSaved(record)
      for (const [name, value] of Object.entries(stored)) {
        // Top-level fields of the record, which the form's typed paths cannot name generically.
        form.setFieldValue(name as never, value as never)
      }
    }
    return { form, saved, storedApart }
  }

  return { ...hook, useRecordForm }
}
