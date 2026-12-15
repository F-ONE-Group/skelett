import type { AnyFieldApi, AnyFormApi } from '@tanstack/react-form'

/** Where an issue sits in the form's values: ["items", 0, "weightKg"]; empty for the whole. */
export type IssuePath = readonly (string | number)[]

/**
 * A problem with the form's values that the server reports, at its place in them: with a
 * rejected save, or with the record as loaded, such as a declaration an authority refused.
 */
export interface Issue {
  path: IssuePath
  message: string
}

/**
 * An error carrying issues, such as a backend's 409, and optionally a summary for the form.
 * Errors are recognized by this shape, so an API client's own error class works as long as it
 * carries these fields.
 */
export interface IssueReport {
  issues: readonly Issue[]
  detail?: string
}

function isIssue(issue: unknown): boolean {
  if (!issue || typeof issue !== 'object') return false
  const { path, message } = issue as Record<string, unknown>
  return Array.isArray(path) && typeof message === 'string'
}

export function isIssueReport(error: unknown): error is IssueReport {
  if (!error || typeof error !== 'object') return false
  const { issues, detail } = error as Record<string, unknown>
  return (
    Array.isArray(issues) &&
    issues.every(isIssue) &&
    (detail === undefined || typeof detail === 'string')
  )
}

/** An issue's path as a field name: ["items", 0, "weightKg"] becomes "items[0].weightKg". */
function fieldName(path: IssuePath): string {
  return path
    .map((part, index) =>
      typeof part === 'number' ? `[${part}]` : index === 0 ? part : `.${part}`,
    )
    .join('')
}

/**
 * Shows issues on the form in place of those shown before: each on its field, as that field's
 * server error, and issues without a field on the form (the record as a whole, or a field the
 * form does not show), after message if given. Issues on a list, such as a row that could not be
 * removed, go to the list's field when the form mounts one; render its FieldError to show them.
 * They show at once, touched or not. A field's issue clears when its value changes, and when a
 * row is added to or removed from a list it sits in, which moves the rows it was about; the
 * form's on any change.
 */
export function showIssues(form: AnyFormApi, issues: readonly Issue[], message?: string) {
  clearIssues(form)
  const shown = new Set(Object.keys(form.fieldInfo))
  const fields = new Map<string, Issue>()
  const formMessages = message ? [message] : []
  for (const issue of issues) {
    const name = fieldName(issue.path)
    if (name && shown.has(name)) {
      if (!fields.has(name)) fields.set(name, issue)
    } else formMessages.push(name ? `${name}: ${issue.message}` : issue.message)
  }
  form.setErrorMap({ onServer: formMessages.join('\n') || undefined })
  // Each field's own error, so form-level rules re-running on a change leave the others alone.
  for (const [name, issue] of fields) setIssue(form, name, issue.message)
  watch(form, fields)
}

/** The issues shown on fields that no change has cleared yet. */
export function standingIssues(form: AnyFormApi): Issue[] {
  return [...(watched.get(form.store)?.values() ?? [])].map(({ issue }) => issue)
}

/** A row an issue sits in: the list, the row's place in it, and the list's rows when last seen. */
interface Row {
  list: string
  index: number
  rows: readonly unknown[]
}

/**
 * Each form's issues shown on fields, by name, with what they are about: the field's value, a
 * list's by its number of rows, so editing one leaves its issue alone, and the rows it sits in.
 */
const watched = new WeakMap<
  AnyFormApi['store'],
  Map<string, { issue: Issue; value: unknown; rows: Row[] }>
>()

function snapshot(value: unknown) {
  return Array.isArray(value) ? value.length : value
}

function rowsOf(form: AnyFormApi, list: string): readonly unknown[] {
  const rows: unknown = form.getFieldValue(list)
  return Array.isArray(rows) ? rows : []
}

/** The rows the field sits in: "rows[2].mrn" sits in the third of "rows". */
function rowsAround(form: AnyFormApi, name: string): Row[] {
  return [...name.matchAll(/\[(\d+)\]/g)].map((match) => {
    const list = name.slice(0, match.index)
    return { list, index: Number(match[1]), rows: rowsOf(form, list) }
  })
}

/**
 * Whether the row is still where it was. Rows are compared by identity: editing a row replaces
 * it with a new object, so with as many rows as before, the rows are taken as edited in place.
 * A changed number of rows leaves those before an added or removed one where they were.
 */
function stillInPlace(form: AnyFormApi, row: Row) {
  const rows = rowsOf(form, row.list)
  const inPlace = rows.length === row.rows.length || rows[row.index] === row.rows[row.index]
  if (inPlace) row.rows = rows
  return inPlace
}

/** Clears the shown issues once what they are about changes. */
function watch(form: AnyFormApi, issues: ReadonlyMap<string, Issue>) {
  const subscribed = watched.has(form.store)
  const about = ([name, issue]: [string, Issue]) =>
    [
      name,
      {
        issue,
        value: snapshot(form.getFieldValue(name)),
        rows: rowsAround(form, name),
      },
    ] as const
  watched.set(form.store, new Map([...issues].map(about)))
  if (subscribed) return
  form.store.subscribe(() => {
    const shown = watched.get(form.store)
    if (!shown) return
    for (const [name, { value, rows }] of shown) {
      const unchanged = snapshot(form.getFieldValue(name)) === value
      if (unchanged && rows.every((row) => stillInPlace(form, row))) continue
      shown.delete(name)
      setIssue(form, name, undefined)
    }
  })
}

// The issues each form's record was loaded with, keyed by its store like submit's unparsed text.
const recordIssues = new WeakMap<AnyFormApi['store'], readonly Issue[]>()

/**
 * Shows the issues the form's record has: those given, which it keeps, or else those it was
 * last given. A save or a reset clears the issues shown; the record's show again after either.
 */
export function showRecordIssues(form: AnyFormApi, issues?: readonly Issue[]) {
  if (issues) recordIssues.set(form.store, issues)
  showIssues(form, recordIssues.get(form.store) ?? [])
}

/** Removes every issue, so a resubmit is not blocked by the previous attempt's. */
export function clearIssues(form: AnyFormApi) {
  watched.get(form.store)?.clear()
  form.setErrorMap({ onServer: undefined })
  for (const name of Object.keys(form.fieldInfo)) {
    if (form.getFieldMeta(name)?.errorMap.onServer !== undefined) {
      setIssue(form, name, undefined)
    }
  }
}

function setIssue(form: AnyFormApi, name: string, message: string | undefined) {
  form.setFieldMeta(name, (meta) => ({
    ...meta,
    errorMap: { ...meta.errorMap, onServer: message },
    errorSourceMap: {
      ...meta.errorSourceMap,
      onServer: message === undefined ? undefined : 'field',
    },
  }))
}

/** Whether the field shows an issue, which shows whether the field was touched or not. */
export function hasIssue(field: AnyFieldApi) {
  return field.state.meta.errorMap.onServer !== undefined
}
