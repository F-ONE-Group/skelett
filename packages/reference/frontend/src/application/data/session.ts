import type { Held } from '@f-one/skelett'
import { ApiError } from '@f-one/skelett/api'
import { apiFetch, send } from './api'
import { queryClient } from './queryClient'

/** Who is signed in, and what they hold: the backend's SessionDocument. */
export interface Session {
  accountId: string
  login: string
  name: string
  hasFirstPassword: boolean
  held: Held[]
  expiresAt: string
}

/** What a page asks for, by the names the backend's catalog has. */
export type Permission =
  | 'customer.read'
  | 'customer.write'
  | 'customer.remove'
  | 'account.read'
  | 'account.manage'

// Whose pages the query client has read for; undefined until the session is first read.
let readFor: string | null | undefined

/**
 * Who is signed in; null for nobody. Every route asks before it shows a page, so this is where
 * the app learns that the session ended or that another person signed in, also in another tab:
 * what the queries found for the person before is dropped then, and is shown to nobody else.
 */
export async function readSession(): Promise<Session | null> {
  const session = await apiFetch<Session>('/api/session').catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  })
  const who = session?.accountId ?? null
  if (readFor !== undefined && readFor !== who) queryClient.clear()
  readFor = who
  return session
}

export const signIn = (login: string, password: string) =>
  apiFetch<Session>('/api/session', send('POST', { login, password }))

export const signOut = () => apiFetch<void>('/api/session', { method: 'DELETE' })

export const changePassword = (current: string, next: string) =>
  apiFetch<void>('/api/session/password', send('PUT', { current, new: next }))
