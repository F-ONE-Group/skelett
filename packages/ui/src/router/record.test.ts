import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isNotFound } from '@tanstack/react-router'
import { loadRecord } from './record.ts'

interface Truck {
  id: string
  registration: string
}

const stored: Truck = { id: 'ku482', registration: 'KU-482 XY' }
const create = () => ({ id: 'fresh', registration: null as string | null })
const read = (id: string) => (id === stored.id ? stored : undefined)

test('at the address "new" the record is a new one, and nothing is read', async () => {
  const loaded = await loadRecord('new', {
    create,
    read: () => assert.fail('a new record is not read'),
  })
  assert.deepEqual(loaded, { record: { id: 'fresh', registration: null }, isNew: true })
})

test('at any other address it is the stored one, as the form holds it', async () => {
  assert.deepEqual(await loadRecord('ku482', { create, read }), { record: stored, isNew: false })
  const loaded = await loadRecord('ku482', {
    create,
    read,
    draft: (truck) => ({ ...truck, registration: truck.registration.toLowerCase() }),
  })
  assert.deepEqual(loaded.record, { id: 'ku482', registration: 'ku-482 xy' })
})

test('where there is none, the route is not found', async () => {
  await assert.rejects(loadRecord('none', { create, read }), isNotFound)
  const refused = () => Promise.reject(Object.assign(new Error('Not Found'), { status: 404 }))
  await assert.rejects(loadRecord('none', { create, read: refused }), isNotFound)
})

test('a read that fails otherwise fails the load, with its error', async () => {
  const down = Object.assign(new Error('Bad Gateway'), { status: 502 })
  await assert.rejects(
    loadRecord('ku482', { create, read: () => Promise.reject(down) }),
    (error) => error === down,
  )
})
