import assert from 'node:assert/strict'
import { test } from 'node:test'
import { actionOf, historyLines, readable } from './historyLines.ts'
import type { HistoryEntry } from './historyLines.ts'

const entry: HistoryEntry = {
  id: 'audt_1',
  occurredAt: '2026-12-25T10:00:00Z',
  event: 'order.updated',
  recordKind: 'order',
  actorKind: 'person',
  actorLabel: 'Ann',
  changes: {
    price: { old: '12.50', new: '14.00' },
    due_on: { old: null, new: '2027-01-31' },
    note: { old: 'Fragile', new: null },
    services: { old: ['lift'], new: ['lift', 'crane'] },
    password_hash: { redacted: true },
    remark: { old: '', new: null },
  },
}

test('a name as code writes it reads as words', () => {
  assert.equal(readable('due_on'), 'Due on')
  assert.equal(readable('price'), 'Price')
  assert.equal(actionOf('order.updated'), 'updated')
  assert.equal(actionOf('released'), 'released')
})

test("an entry's changes are lines of what was and is, without what changed nothing", () => {
  assert.deepEqual(historyLines(entry), [
    { field: 'price', label: 'Price', old: '12.50', new: '14.00', redacted: false },
    { field: 'due_on', label: 'Due on', old: undefined, new: '2027-01-31', redacted: false },
    { field: 'note', label: 'Note', old: 'Fragile', new: undefined, redacted: false },
    { field: 'services', label: 'Services', old: 'lift', new: 'lift, crane', redacted: false },
    { field: 'password_hash', label: 'Password hash', redacted: true },
  ])
})

test("the app's names for fields and its way to say a value win", () => {
  const lines = historyLines(
    entry,
    { due_on: 'Due', 'order.price': 'Agreed price', 'invoice.price': 'Total' },
    (field, value) => (field === 'price' ? `€ ${String(value)}` : undefined),
  )
  assert.deepEqual(
    lines.slice(0, 2).map(({ label, old, new: next }) => [label, old, next]),
    [
      ['Agreed price', '€ 12.50', '€ 14.00'],
      ['Due', undefined, '2027-01-31'],
    ],
  )
})

test('an entry without changes has no lines', () => {
  assert.deepEqual(historyLines({ ...entry, changes: null }), [])
})

test("a yes or a no is said in the reader's words, also in a list", () => {
  const flags = { is_active: { old: true, new: false }, checks: { old: null, new: [true, false] } }
  const lines = historyLines({ ...entry, changes: flags }, {}, undefined, { yes: 'Ja', no: 'Nein' })
  assert.deepEqual(
    lines.map(({ old, new: next }) => [old, next]),
    [
      ['Ja', 'Nein'],
      [undefined, 'Ja, Nein'],
    ],
  )
  // Without the words, as they are stored.
  assert.deepEqual(
    historyLines({ ...entry, changes: flags }).map(({ old, new: next }) => [old, next]),
    [
      ['true', 'false'],
      [undefined, 'true, false'],
    ],
  )
})
