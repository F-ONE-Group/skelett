import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { ApiError } from './apiError.ts'
import { createApiFetch } from './apiFetch.ts'
import { germanIssueWords } from './issueWords.ts'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

/** Answers the next request, and keeps what was asked. */
function answer(status: number, body?: unknown) {
  const asked: { url: string; headers: Record<string, string> }[] = []
  globalThis.fetch = async (url, init) => {
    asked.push({ url: String(url), headers: init?.headers as Record<string, string> })
    return new Response(body === undefined ? null : JSON.stringify(body), { status })
  }
  return asked
}

async function refusal(work: Promise<unknown>): Promise<ApiError> {
  try {
    await work
  } catch (error) {
    assert.ok(error instanceof ApiError)
    return error
  }
  throw new Error('The request was not refused')
}

test('a 2xx is its parsed body, and a 204 nothing', async () => {
  const apiFetch = createApiFetch()
  answer(200, { id: 'item_1' })
  assert.deepEqual(await apiFetch('/api/items/item_1'), { id: 'item_1' })
  answer(204)
  assert.equal(await apiFetch('/api/items/item_1', { method: 'DELETE' }), undefined)
})

test("every request carries the app's headers, and a call's own win", async () => {
  const apiFetch = createApiFetch({ headers: () => ({ 'Accept-Language': 'de', 'X-App': 'a' }) })
  const asked = answer(200, {})
  await apiFetch('/api/items', { headers: { 'X-App': 'b' } })
  assert.deepEqual(asked[0].headers, {
    Accept: 'application/json',
    'Accept-Language': 'de',
    'X-App': 'b',
  })
})

test('a refusal is an ApiError with its issues by path, in the words the server said', async () => {
  answer(400, {
    status_code: 400,
    detail: 'Not as it is.',
    extra: [{ path: ['name'], message: 'Taken by the house' }, { reason: 'not an issue' }],
  })
  const error = await refusal(createApiFetch()('/api/items/item_1', { method: 'PUT' }))
  assert.equal(error.status, 400)
  assert.equal(error.detail, 'Not as it is.')
  assert.equal(error.code, undefined)
  assert.deepEqual(error.issues, [{ path: ['name'], message: 'Taken by the house' }])
})

test("what comes with a code is said in the pages' words, with its number", async () => {
  answer(400, {
    detail: 'What was entered is not accepted as it is.',
    code: 'refused',
    extra: [
      {
        path: ['note'],
        message: 'At most 200 characters',
        code: 'at_most_characters',
        count: '200',
      },
      { path: ['name'], message: 'Required', code: 'required' },
      { path: ['eori'], message: 'An EORI starts with a country', code: 'unknown_to_the_pages' },
    ],
  })
  const apiFetch = createApiFetch({ issueWords: () => germanIssueWords })
  const error = await refusal(apiFetch('/api/items/item_1', { method: 'PUT' }))
  assert.equal(error.detail, 'Die Eingaben werden so nicht angenommen.')
  assert.equal(error.code, 'refused')
  assert.deepEqual(error.issues, [
    { path: ['note'], message: 'Höchstens 200 Zeichen' },
    { path: ['name'], message: 'Pflichtfeld' },
    { path: ['eori'], message: 'An EORI starts with a country' },
  ])
})

test('a stale save keeps its code', async () => {
  answer(409, { detail: 'Somebody else has saved this since it was opened.', code: 'stale' })
  const error = await refusal(createApiFetch()('/api/items/item_1', { method: 'PUT' }))
  assert.equal(error.status, 409)
  assert.equal(error.code, 'stale')
})

test('a 401 is heard with its URL, and an answer without a body says its status', async () => {
  const heard: string[] = []
  const apiFetch = createApiFetch({ onUnauthorized: (url) => heard.push(url) })
  globalThis.fetch = async () => new Response('gone', { status: 401, statusText: 'Unauthorized' })
  const error = await refusal(apiFetch('/api/session'))
  assert.deepEqual(heard, ['/api/session'])
  assert.equal(error.detail, 'Unauthorized')
  assert.deepEqual(error.issues, [])
})
