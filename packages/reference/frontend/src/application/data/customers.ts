import type { HistoryEntry } from '@f-one/skelett'
import { newId } from '@f-one/skelett/api'
import type { RowList } from '@f-one/skelett/query'
import { apiFetch, send } from './api'
import { queryClient } from './queryClient'

/** A customer as its page reads and saves it: the backend's CustomerDocument. */
export interface Customer {
  id: string
  /** As it was read, and sent back so with a save; null where none was read yet. */
  revision: number | null
  name: string
  contact: string | null
  city: string | null
  creditLimit: string | null
  isActive: boolean
}

export type CustomerRow = Omit<Customer, 'revision'>

export const newCustomer = (): Customer => ({
  id: newId('cust'),
  revision: null,
  name: '',
  contact: null,
  city: null,
  creditLimit: null,
  isActive: true,
})

/** The customers as a list the backend filters, sorts and pages. */
export const customers: RowList<CustomerRow> = {
  resource: 'customers',
  list: (request, options) =>
    apiFetch('/api/customers/rows', { ...send('POST', request), ...options }),
}

/** The lists that show customers read them again. */
const changed = () => queryClient.invalidateQueries({ queryKey: [customers.resource] })

export const getCustomer = (id: string) => apiFetch<Customer>(`/api/customers/${id}`)

export async function saveCustomer(customer: Customer) {
  const saved = await apiFetch<Customer>(`/api/customers/${customer.id}`, send('PUT', customer))
  await changed()
  return saved
}

export async function removeCustomer(id: string) {
  await apiFetch<void>(`/api/customers/${id}`, { method: 'DELETE' })
  await changed()
}

export const sendStatement = (id: string) =>
  apiFetch<void>(`/api/customers/${id}/statement`, { method: 'POST' })

export const getCustomerHistory = (id: string) =>
  apiFetch<HistoryEntry[]>(`/api/customers/${id}/history`)
