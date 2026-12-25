import { createContext, use } from 'react'
import { mayAll } from './may'
import type { May } from './may'

export const MayContext = createContext<May>(mayAll)

/**
 * Whether the signed-in person may: `const may = useMay()`, then `may('order.release')` for a
 * permission held everywhere, `may('order.release', order.organizationId)` for one held in the
 * scope what is shown is about, and `may.anywhere('order.read')` for one held in any scope at
 * all. Without an AccessProvider around it, everything may be done.
 */
export function useMay(): May {
  return use(MayContext)
}
