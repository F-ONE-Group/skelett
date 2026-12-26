import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mayAll, mayOf } from './may.ts'

const may = mayOf([
  { scope: null, permissions: ['item.read'] },
  { scope: 'a', permissions: ['item.write'] },
  { scope: 'b', permissions: ['shelf.read', 'item.write'] },
])

test('a permission held everywhere is held in every scope and in none', () => {
  assert.equal(may('item.read'), true)
  assert.equal(may('item.read', 'z'), true)
  assert.equal(may('item.read', null), true)
})

test('a permission held in a scope is held there alone', () => {
  assert.equal(may('item.write', 'a'), true)
  assert.equal(may('item.write', 'z'), false)
  // Without a scope only everywhere counts, as the API decides it.
  assert.equal(may('item.write'), false)
  assert.equal(may('shelf.read', 'a'), false)
  assert.equal(may('shelf.read', 'b'), true)
})

test('anywhere is any scope at all', () => {
  assert.equal(may.anywhere('item.read'), true)
  assert.equal(may.anywhere('shelf.read'), true)
  assert.equal(may.anywhere('shelf.write'), false)
})

test('a requirement is a name, or a name with where', () => {
  assert.equal(may.meets(undefined), true)
  assert.equal(may.meets('item.read'), true)
  assert.equal(may.meets('item.write'), false)
  assert.equal(may.meets({ permission: 'item.write', scope: 'a' }), true)
  assert.equal(may.meets({ permission: 'item.write', scope: 'z' }), false)
  assert.equal(may.meets({ permission: 'shelf.read', anywhere: true }), true)
  assert.equal(may.meets({ permission: 'shelf.write', anywhere: true }), false)
})

test('nobody signed in may do nothing, and an app without permissions everything', () => {
  const nobody = mayOf([])
  assert.equal(nobody('item.read'), false)
  assert.equal(nobody.anywhere('item.read'), false)
  assert.equal(nobody.meets('item.read'), false)
  assert.equal(mayAll('anything'), true)
  assert.equal(mayAll.meets({ permission: 'anything', scope: 'a' }), true)
})
