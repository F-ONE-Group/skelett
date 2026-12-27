import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recordErrors } from './rules.ts'

interface Truck {
  registration: string | null
  axles: number | null
  hired: boolean
  note: string | null
}

const truck: Truck = { registration: '  ', axles: 0, hired: false, note: null }

test('a required field is empty with nothing in it or with spaces alone', () => {
  assert.deepEqual(recordErrors(truck, ['registration', 'note'], 'Required'), {
    fields: { registration: 'Required', note: 'Required' },
  })
})

test('a zero and a false are values', () => {
  assert.equal(recordErrors(truck, ['axles', 'hired'], 'Required'), undefined)
})

test("a rule's word on a field stands over Required, and the rules say the rest", () => {
  const errors = recordErrors(truck, ['registration'], 'Required', (record) => ({
    fields: {
      registration: 'A hired truck needs its registration',
      ...(record.axles === 0 ? { axles: 'At least two' } : {}),
    },
  }))
  assert.deepEqual(errors, {
    fields: { registration: 'A hired truck needs its registration', axles: 'At least two' },
  })
})

test('a record with nothing wrong reports nothing, with rules that hold', () => {
  const sound = { ...truck, registration: 'KU-123' }
  assert.equal(
    recordErrors(sound, ['registration'], 'Required', () => undefined),
    undefined,
  )
})
