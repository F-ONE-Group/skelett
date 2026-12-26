import { createApiFetch } from '@f-one/skelett/api'

let signedOut: (() => void) | undefined

/**
 * Who hears that the server no longer knows the session: the router, which shows signing in.
 * Returns what stops it listening.
 */
export function onSignedOut(listener: () => void) {
  signedOut = listener
  return () => {
    signedOut = undefined
  }
}

/** The fetch every function of the data layer calls. */
export const apiFetch = createApiFetch({
  // Asking who is signed in is answered 401 for nobody: an answer, and no session that ran out.
  onUnauthorized: (url) => {
    if (url !== '/api/session') signedOut?.()
  },
})

/** A request with a JSON body. */
export function send(method: 'POST' | 'PUT', body: unknown): RequestInit {
  return { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }
}
