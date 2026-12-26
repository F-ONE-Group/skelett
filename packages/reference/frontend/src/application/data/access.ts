import { createAccess } from '@f-one/skelett'
import type { Permission } from './session'

/** useMay and May with the app's own permission names: a name that is none of them is a type error. */
export const { useMay, May } = createAccess<Permission>()
