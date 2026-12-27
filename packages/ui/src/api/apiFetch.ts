// Named with its extension: Node runs this file's tests on the source as it is.
import { ApiError } from './apiError.ts'
import type { ApiIssue } from './apiError'
import type { IssueWords } from './issueWords'

export interface ApiFetchOptions {
  /**
   * Headers every request carries, asked for with each request: such as Accept-Language with
   * the language the pages speak now.
   */
  headers?: () => Record<string, string>
  /**
   * The pages' words for the codes the API refuses with, asked for with each refusal, so a
   * change of language takes effect at once. Without them the API's own English shows.
   */
  issueWords?: () => IssueWords
  /**
   * Hears that the server no longer knows who is asking (401), with the URL that was answered
   * and the method it was asked with, in capitals: the session ran out, or was ended elsewhere.
   * Where the app keeps who is signed in. A page that was read leads to signing in; what a
   * person sent, a save or an action, is better refused where they are, as its form or its
   * action shows it, so that what they entered stays.
   */
  onUnauthorized?: (url: string, method: string) => void
}

function isIssue(item: unknown): item is ApiIssue {
  if (!item || typeof item !== 'object') return false
  const { path, message } = item as Record<string, unknown>
  return Array.isArray(path) && typeof message === 'string'
}

/** The pages' words for the code, with its number; the server's where they have none. */
function worded(
  words: IssueWords | undefined,
  said: string,
  code: unknown,
  count: unknown,
): string {
  const text =
    typeof code === 'string' ? (words as Record<string, string> | undefined)?.[code] : undefined
  return text === undefined ? said : text.replace('{count}', typeof count === 'string' ? count : '')
}

/**
 * The fetch an app's API functions call, such as the ones generated from the backend's OpenAPI
 * document: it returns the parsed JSON body, or nothing for a 204, and throws an ApiError for
 * any other answer than a 2xx, read from the refusal skelett's backend sends:
 * { detail, code, extra: [{ path, message, code, count }] }.
 *
 * An answer that says no reason, as a proxy's is while the API is down, has no detail: a form
 * or an action then says its own words for it.
 *
 * @example
 * export const apiFetch = createApiFetch({
 *   issueWords: () => (language() === 'de' ? germanIssueWords : englishIssueWords),
 *   onUnauthorized: (url, method) => {
 *     if (method === 'GET') showSignIn()
 *   },
 * })
 */
export function createApiFetch({ headers, issueWords, onUnauthorized }: ApiFetchOptions = {}) {
  return async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
    // A call's own headers win, by their names in any case, however the call wrote them.
    const sent = new Headers({ Accept: 'application/json', ...headers?.() })
    new Headers(options.headers).forEach((value, name) => sent.set(name, value))
    const response = await fetch(url, { ...options, headers: sent })
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => undefined)
      const envelope = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
      const words = issueWords?.()
      const said = typeof envelope.detail === 'string' ? envelope.detail : ''
      // Litestar's own errors keep other details in extra; only issues are kept.
      const issues = (Array.isArray(envelope.extra) ? envelope.extra.filter(isIssue) : []).map(
        (issue) => {
          const { code, count } = issue as ApiIssue & Record<string, unknown>
          return { path: issue.path, message: worded(words, issue.message, code, count) }
        },
      )
      if (response.status === 401) onUnauthorized?.(url, (options.method ?? 'GET').toUpperCase())
      throw new ApiError(
        response.status,
        worded(words, said, envelope.code, undefined),
        issues,
        typeof envelope.code === 'string' ? envelope.code : undefined,
      )
    }
    if (response.status === 204) return undefined as T
    return (await response.json()) as T
  }
}
