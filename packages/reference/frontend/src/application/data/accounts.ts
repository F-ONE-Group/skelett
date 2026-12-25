import type { FollowedLink } from '@f-one/skelett/router'
import type { RowList } from '@f-one/skelett/query'
import { ApiError } from '@f-one/skelett/api'
import { apiFetch, send } from './api'
import { queryClient } from './queryClient'
import type { Session } from './session'

/** An account as the list of people shows it: the backend's AccountRowSchema. */
export interface AccountRow {
  id: string
  login: string
  name: string
  lockedAt: string | null
  lastSignInAt: string | null
}

/** An account with the roles it holds: the backend's AccountDocument. */
export interface Account {
  id: string
  login: string
  name: string
  isLocked: boolean
  hasPassword: boolean
  roleIds: string[]
}

export interface Role {
  id: string
  name: string
  description: string | null
}

export const accounts: RowList<AccountRow> = {
  resource: 'accounts',
  list: (request, options) =>
    apiFetch('/api/accounts/rows', { ...send('POST', request), ...options }),
}

/** The lists that show people read them again. */
const changed = () => queryClient.invalidateQueries({ queryKey: [accounts.resource] })

export const getRoles = () => apiFetch<Role[]>('/api/accounts/roles')

export const getAccount = (id: string) => apiFetch<Account>(`/api/accounts/${id}`)

export async function invite(person: Pick<Account, 'login' | 'name' | 'roleIds'>) {
  await apiFetch<Account>('/api/accounts', send('POST', person))
  await changed()
}

export async function saveAccount({ id, name, isLocked, roleIds }: Account) {
  await apiFetch<Account>(`/api/accounts/${id}`, send('PUT', { name, isLocked, roleIds }))
  await changed()
}

export const sendLinkAgain = (id: string) =>
  apiFetch<void>(`/api/accounts/${id}/link`, { method: 'POST' })

/** What a signed-out person does about their account, by the links the app mails. */
export const askForLink = (login: string) =>
  apiFetch<void>('/api/account-links', send('POST', { login }))

/** The link a token is of; null once it is used up or has run out. */
export async function readLink(token: string): Promise<FollowedLink | null> {
  try {
    return await apiFetch<FollowedLink>(`/api/account-links/${token}`)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export const choosePassword = (token: string, password: string) =>
  apiFetch<Session>(`/api/account-links/${token}`, send('POST', { password }))
