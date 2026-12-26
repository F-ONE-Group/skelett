import type { Held } from '@f-one/skelett'
import { ApiError } from '@f-one/skelett/api'
import { apiFetch, send } from './api'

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

/** Who is signed in; null for nobody. */
export async function readSession(): Promise<Session | null> {
  try {
    return await apiFetch<Session>('/api/session')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export const signIn = (login: string, password: string) =>
  apiFetch<Session>('/api/session', send('POST', { login, password }))

export const signOut = () => apiFetch<void>('/api/session', { method: 'DELETE' })

export const changePassword = (current: string, next: string) =>
  apiFetch<void>('/api/session/password', send('PUT', { current, new: next }))
