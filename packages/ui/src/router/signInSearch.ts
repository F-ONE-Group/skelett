/** A path within the app, so that signing in leads nowhere else. */
export function ownPath(path: string | undefined): string {
  return path && path.startsWith('/') && !path.startsWith('//') ? path : '/'
}

/**
 * A sign-in route's search: the page to go on to once signed in, which the route that asked
 * for the session names. For the route's validateSearch.
 *
 * @example
 * // The route the pages are under asks for a session:
 * beforeLoad: async ({ location }) => {
 *   const session = await readSession()
 *   if (!session) throw redirect({ to: '/sign-in', search: { goOnTo: location.href } })
 *   return { session }
 * }
 */
export function signInSearch(search: Record<string, unknown>): { goOnTo?: string } {
  return { goOnTo: typeof search.goOnTo === 'string' ? search.goOnTo : undefined }
}
