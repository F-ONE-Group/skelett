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
   * Hears that the server no longer knows who is asking (401), with the URL that was answered:
   * the session ran out, or was ended elsewhere. Where the app keeps who is signed in.
   */
  onUnauthorized?: (url: string) => void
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
 * @example
 * export const apiFetch = createApiFetch({
 *   issueWords: () => (language() === 'de' ? germanIssueWords : englishIssueWords),
 *   onUnauthorized: () => session.clear(),
 * })
 */
export function createApiFetch({ headers, issueWords, onUnauthorized }: ApiFetchOptions = {}) {
  return async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(url, {
      ...options,
      headers: { Accept: 'application/json', ...headers?.(), ...options.headers },
    })
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => undefined)
      const envelope = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
      const words = issueWords?.()
      const said = typeof envelope.detail === 'string' ? envelope.detail : response.statusText
      // Litestar's own errors keep other details in extra; only issues are kept.
      const issues = (Array.isArray(envelope.extra) ? envelope.extra.filter(isIssue) : []).map(
        (issue) => {
          const { code, count } = issue as ApiIssue & Record<string, unknown>
          return { path: issue.path, message: worded(words, issue.message, code, count) }
        },
      )
      if (response.status === 401) onUnauthorized?.(url)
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
