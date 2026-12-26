import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newId } from './id.ts'

test("an id is its prefix and ten characters of the backend's alphabet", () => {
  const ids = Array.from({ length: 200 }, () => newId('cust'))
  for (const id of ids) assert.match(id, /^cust_[a-z0-9]{10}$/)
  assert.equal(new Set(ids).size, ids.length)
})
