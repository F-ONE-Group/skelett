import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isStale, takeTheirs } from './stale.ts'

const words = { theirs: (value: string) => `They saved ${value}`, theirsUnsaid: 'They changed it' }

const opened = {
  revision: 1,
  name: 'Huber Logistik',
  contact: 'Anna Huber',
  creditLimit: '5000.00',
  note: null,
  isActive: true,
  lines: [{ goods: 'Tiles', weight: 1800 }],
}

test('a save is stale by the code the API refuses it with', () => {
  assert.equal(isStale({ status: 409, code: 'stale' }), true)
  assert.equal(isStale({ status: 409, code: 'taken' }), false)
  assert.equal(isStale(new Error('409')), false)
  assert.equal(isStale(undefined), false)
})

test('a field this person left takes theirs, and one only this person changed is kept', () => {
  const mine = { ...opened, contact: 'Bernd Bauer' }
  const theirs = { ...opened, revision: 2, creditLimit: '8000.00' }
  const { taken, issues } = takeTheirs(opened, mine, theirs, words)
  assert.deepEqual(taken, ['revision', 'name', 'creditLimit', 'note', 'isActive', 'lines'])
  assert.deepEqual(issues, [])
})

test('a field both changed keeps this person’s value and says theirs', () => {
  const mine = { ...opened, creditLimit: '6000.00', contact: 'Bernd Bauer', note: 'Calls first' }
  const theirs = { ...opened, revision: 2, creditLimit: '8000.00', contact: null, note: 7 }
  const { taken, issues } = takeTheirs(opened, mine, theirs, words)
  assert.deepEqual(taken, ['revision', 'name', 'isActive', 'lines'])
  assert.deepEqual(issues, [
    { path: ['contact'], message: 'They changed it' },
    { path: ['creditLimit'], message: 'They saved 8000.00' },
    { path: ['note'], message: 'They saved 7' },
  ])
})

test('both changing a field to the same value is no conflict', () => {
  const mine = { ...opened, contact: 'Bernd Bauer' }
  const theirs = { ...opened, revision: 2, contact: 'Bernd Bauer' }
  assert.deepEqual(takeTheirs(opened, mine, theirs, words).issues, [])
})

test('a list is one field: a change inside it by both is a conflict on the whole of it', () => {
  const mine = { ...opened, lines: [{ goods: 'Tiles', weight: 1900 }] }
  const theirs = {
    ...opened,
    revision: 2,
    lines: [...opened.lines, { goods: 'Grout', weight: 40 }],
  }
  const { taken, issues } = takeTheirs(opened, mine, theirs, words)
  assert.equal(taken.includes('lines'), false)
  assert.deepEqual(issues, [{ path: ['lines'], message: 'They changed it' }])
  // A list this person left as it was, by its values and not by being the same list, takes theirs.
  const untouched = { ...opened, lines: [{ goods: 'Tiles', weight: 1800 }] }
  assert.equal(takeTheirs(opened, untouched, theirs, words).taken.includes('lines'), true)
})
