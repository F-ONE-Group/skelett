/*
 * The pages' end of the API's contract: the fetch every API function calls, and the error it
 * throws for a refusal, which skelett's forms and actions read. The backend's end is the Python
 * package skelett, in skelett.api. An entry of its own, which imports nothing.
 */

export { ApiError } from './apiError'
export type { ApiIssue } from './apiError'
export { createApiFetch } from './apiFetch'
export type { ApiFetchOptions } from './apiFetch'
export { newId } from './id'
export { englishIssueWords, germanIssueWords } from './issueWords'
export type { IssueWords } from './issueWords'
