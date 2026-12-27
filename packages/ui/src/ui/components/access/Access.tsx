import { use } from 'react'
import type { ReactNode } from 'react'
import { mayOf } from './may'
import type { Held, Requirement } from './may'
import { MayContext } from './mayContext'

export interface AccessProviderProps {
  /**
   * What the signed-in person holds, as the session's document has it (held). While nobody is
   * signed in, or the session is still being read, pass an empty list: nothing may be done.
   */
  held: readonly Held[]
  children: ReactNode
}

/**
 * Says what the signed-in person may do, to everything inside it: useMay, May, and the actions
 * of an ActionGroup, an ActionMenu and an ActionButton, which leave out what asks for a
 * permission the person does not hold. Mount it once, around the app's pages, with the
 * session's held.
 *
 * The pages show and hide by it and the API decides again on every request: what is hidden
 * here is refused there too.
 */
export function AccessProvider({ held, children }: AccessProviderProps) {
  return <MayContext value={mayOf(held)}>{children}</MayContext>
}

export interface MayProps<TPermission extends string = string> {
  /** What its children ask for: a permission's name, or one with the scope it is held in. */
  requires: Requirement<TPermission>
  /** Shown in their place to whoever may not. @default nothing */
  fallback?: ReactNode
  children: ReactNode
}

/**
 * Shows its children to whoever holds the permission, and nothing, or the fallback, to
 * everybody else: a panel, a section, a field's editor. An action says requires itself and
 * needs no May around it.
 */
export function May<TPermission extends string = string>({
  requires,
  fallback = null,
  children,
}: MayProps<TPermission>) {
  return use(MayContext).meets(requires) ? children : fallback
}
