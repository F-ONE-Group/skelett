import type { FollowedLink } from '@f-one/skelett/router'
import type { RowList } from '@f-one/skelett/query'
import { ApiError } from '@f-one/skelett/api'
import { apiFetch, send } from './api'
import { queryClient, useObserved } from './queryClient'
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

/** An invitation not yet followed: the backend's InvitationDocument. */
export interface Invitation {
  id: string
  login: string
  name: string | null
  roleIds: string[]
  expiresAt: string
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

/** The invitations not yet followed, which the people's page lists beside the accounts. */
export function useInvitations() {
  return useObserved({
    queryKey: [accounts.resource, 'invitations'],
    queryFn: () => apiFetch<Invitation[]>('/api/accounts/invitations'),
  })
}

/**
 * Mails the address a link, which makes its account once it is followed: without a name,
 * the invited person says theirs there. Inviting an address again mails a new link in place
 * of the one before.
 */
export async function invite({
  login,
  name,
  roleIds,
}: Pick<Invitation, 'login' | 'roleIds'> & {
  name: string | null
}) {
  const person = { login, name: name?.trim() || null, roleIds }
  await apiFetch<Invitation>('/api/accounts', send('POST', person))
  await changed()
}

export async function withdrawInvitation(id: string) {
  await apiFetch<void>(`/api/accounts/invitations/${id}`, { method: 'DELETE' })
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

/**
 * Does what the link is for, with what its page asked for. Whoever chose a password by it is
 * signed in, and the answer is their session; otherwise there is none.
 */
export const followLink = (token: string, given: { password?: string; name?: string }) =>
  apiFetch<Session | undefined>(`/api/account-links/${token}`, send('POST', given))

/**
 * Mails the new address a link that makes it what the signed-in person signs in with, once
 * they follow it. Their password shows that it is them who asks.
 */
export const askForLogin = (login: string, password: string) =>
  apiFetch<void>('/api/account-links/login', send('POST', { login, password }))
