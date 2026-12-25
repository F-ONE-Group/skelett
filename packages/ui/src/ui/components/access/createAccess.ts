import type { ReactNode } from 'react'
import { May } from './Access'
import type { MayProps } from './Access'
import type { May as MayAnswer } from './may'
import { useMay } from './mayContext'

/**
 * useMay and May with the app's own permission names, so a name that is not one of them is a
 * type error and not a part of a page nobody sees. An app calls it once, with the type its API
 * generates for its permissions.
 *
 * @example
 * export const { useMay, May } = createAccess<Permission>()
 */
export function createAccess<TPermission extends string>() {
  return {
    useMay: useMay as () => MayAnswer<TPermission>,
    May: May as (props: MayProps<TPermission>) => ReactNode,
  }
}
