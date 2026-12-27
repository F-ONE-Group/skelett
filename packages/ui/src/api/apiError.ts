/** What the server found wrong, with a path into the request body, such as ["name"]. */
export interface ApiIssue {
  path: (string | number)[]
  message: string
}

/**
 * A non-2xx response from the API. detail is the server's summary, and empty where the answer
 * has none, issues lists what was wrong where the server can say, such as a name another record
 * has, and code is there where a page does more than show the words: 'stale' for a record
 * somebody else saved since it was opened. Skelett's forms and actions read it by this shape: a
 * form shows each issue on its field, an action its detail, and both their own words where
 * there is no detail.
 */
export class ApiError extends Error {
  readonly status: number
  readonly detail: string
  readonly issues: ApiIssue[]
  readonly code: string | undefined

  constructor(status: number, detail: string, issues: ApiIssue[] = [], code?: string) {
    super(`API request failed with ${status}${detail && `: ${detail}`}`)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.issues = issues
    this.code = code
  }
}
