import { useSelector } from '@tanstack/react-form'
import type { ReactNode } from 'react'
import { useFormContext } from '../form/contexts'
import { AnnotationsContext } from './annotations'
import type { Annotations } from './annotations'

export interface AnnotateProps<TValues> {
  /**
   * Derives the annotations from the form's values, and from anything else in scope, such as a
   * customer's history. It runs again whenever a value changes, and nothing is stored, so an
   * annotation goes away once its rule no longer applies.
   */
  with: (values: TValues) => Annotations
  children: ReactNode
}

/**
 * Annotates the fields inside it from a rules function over the form's values: bound fields show
 * the annotations under their names, and useAnnotations reads them anywhere else inside, such as
 * in a custom component. Annotations never block saving; rules that must hold are validators.
 */
export function Annotate<TValues>({ with: annotate, children }: AnnotateProps<TValues>) {
  const form = useFormContext()
  const values = useSelector(form.store, (state) => state.values as unknown as TValues)
  return <AnnotationsContext value={annotate(values)}>{children}</AnnotationsContext>
}
