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
    // By their names in small letters, as a request carries them.
    asked.push({ url: String(url), headers: Object.fromEntries(new Headers(init?.headers)) })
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
    accept: 'application/json',
    'accept-language': 'de',
    'x-app': 'b',
  })
})

test("a call's headers are taken as fetch takes them: an object, a Headers or pairs", async () => {
  const apiFetch = createApiFetch({ headers: () => ({ 'X-App': 'a' }) })
  const asked = answer(200, {})
  await apiFetch('/api/items', {
    method: 'POST',
    headers: new Headers({ 'Content-Type': 'application/json', 'x-app': 'b' }),
  })
  await apiFetch('/api/items', { method: 'POST', headers: [['Content-Type', 'text/csv']] })
  assert.deepEqual(asked[0].headers, {
    accept: 'application/json',
    'content-type': 'application/json',
    'x-app': 'b',
  })
  assert.deepEqual(asked[1].headers, {
    accept: 'application/json',
    'content-type': 'text/csv',
    'x-app': 'a',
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

test('a 401 is heard with its URL and the method it was asked with', async () => {
  const heard: string[][] = []
  const apiFetch = createApiFetch({ onUnauthorized: (url, method) => heard.push([url, method]) })
  answer(401, { detail: 'Sign in.', code: 'signed_out' })
  await refusal(apiFetch('/api/session'))
  await refusal(apiFetch('/api/items/item_1', { method: 'put' }))
  assert.deepEqual(heard, [
    ['/api/session', 'GET'],
    ['/api/items/item_1', 'PUT'],
  ])
})

test('an answer that says no reason has no detail, whatever its status is called', async () => {
  globalThis.fetch = async () =>
    new Response('<html>Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' })
  const error = await refusal(createApiFetch()('/api/items'))
  assert.equal(error.status, 502)
  assert.equal(error.detail, '')
  assert.equal(error.message, 'API request failed with 502')
  assert.deepEqual(error.issues, [])
})
