import { createContext, use } from 'react'
import type { Annotation } from '../ui/components/inline-field'

/** Annotations by field name, such as "actions[1].locationId"; one or several per field. */
export type Annotations = Record<string, Annotation | readonly Annotation[] | undefined>

/** The annotations Annotate derived for the fields inside it. */
export const AnnotationsContext = createContext<Annotations>({})

/**
 * The annotations under a field name, or under several, such as a window's start and end. One
 * annotation under several of the names, such as a note on a party and its place, shows once.
 */
export function useAnnotations(names: string | readonly string[]): Annotation[] {
  const annotations = use(AnnotationsContext)
  const all = (typeof names === 'string' ? [names] : names).flatMap(
    (name) => annotations[name] ?? [],
  )
  return [...new Set(all)]
}
