/**
 * The permissions a person holds in one scope, as the session's document lists them: a part of
 * the app's data that the app names, such as an organization's id, or everywhere, where the
 * scope is null.
 */
export interface Held {
  scope: string | null
  permissions: readonly string[]
}

/** What an action or a part of a page asks for: a permission, held in a scope or anywhere. */
export type Requirement<TPermission extends string = string> =
  | TPermission
  | {
      permission: TPermission
      /** The scope what is shown is about, such as the open record's organization. */
      scope?: string | null
      /**
       * Held in any scope at all: for what leads to a list of what the person may see, such as
       * an entry of the navigation.
       */
      anywhere?: boolean
    }

/**
 * Answers whether the signed-in person may: whether they hold the permission in the scope, or
 * everywhere. Without a scope, only everywhere counts, as the API decides it.
 */
export interface May<TPermission extends string = string> {
  (permission: TPermission, scope?: string | null): boolean
  /** Whether they hold it in any scope at all. */
  anywhere: (permission: TPermission) => boolean
  /** Whether they meet what an action or a part of a page asks for. */
  meets: (requirement: Requirement<TPermission> | undefined) => boolean
}

/** What a person may do, from what they hold. */
export function mayOf(held: readonly Held[]): May {
  const everywhere = new Set<string>()
  const scoped = new Map<string, Set<string>>()
  const somewhere = new Set<string>()
  for (const { scope, permissions } of held) {
    const names = scope === null ? everywhere : (scoped.get(scope) ?? new Set<string>())
    if (scope !== null) scoped.set(scope, names)
    for (const name of permissions) {
      names.add(name)
      somewhere.add(name)
    }
  }
  const may = ((permission, scope) =>
    everywhere.has(permission) ||
    (scope != null && (scoped.get(scope)?.has(permission) ?? false))) as May
  may.anywhere = (permission) => somewhere.has(permission)
  may.meets = (requirement) => {
    if (requirement === undefined) return true
    if (typeof requirement === 'string') return may(requirement)
    return requirement.anywhere
      ? may.anywhere(requirement.permission)
      : may(requirement.permission, requirement.scope)
  }
  return may
}

/** Where nothing says who is signed in, everything may be done: an app without permissions. */
export const mayAll: May = Object.assign(() => true, { anywhere: () => true, meets: () => true })
