import { createFormHookContexts } from '@tanstack/react-form'

/** Shared by an app's form hook and the bound components, which read their field or form here. */
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
