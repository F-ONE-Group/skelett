import { createApiFetch } from '@f-one/skelett/api'

let signedOut: (() => void) | undefined

/**
 * Who hears that the server no longer knows the session of a page that reads: the router, which
 * shows signing in. Returns what stops it listening.
 */
export function onSignedOut(listener: () => void) {
  signedOut = listener
  return () => {
    signedOut = undefined
  }
}

/** The fetch every function of the data layer calls. */
export const apiFetch = createApiFetch({
  // A read that is answered 401 leads to signing in. What a person sends, a save or an action,
  // is refused where they are, as its form or its action shows it, so that what they entered
  // stays. A list's rows are asked for with POST, and are a read. Asking who is signed in is
  // answered 401 for nobody: an answer, and no session that ran out.
  onUnauthorized: (url, method) => {
    const reads = method === 'GET' || url.endsWith('/rows')
    if (reads && url !== '/api/session') signedOut?.()
  },
})

/** A request with a JSON body. */
export function send(method: 'POST' | 'PUT', body: unknown): RequestInit {
  return { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }
}
