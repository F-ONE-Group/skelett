/** One side or both of a field's change, as the trail keeps it; a secret says it is redacted. */
export interface HistoryChange {
  old?: unknown
  new?: unknown
  redacted?: boolean
}

/** An entry of the audit trail, as skelett.audit's AuditEntrySchema sends it. */
export interface HistoryEntry {
  id: string
  /** When, as an ISO date and time. */
  occurredAt: string
  /** What happened, as "<kind>.<action>": order.updated. */
  event: string
  recordKind: string
  recordLabel?: string | null
  /** Who did it: a 'person', a 'key', or the 'system' itself. */
  actorKind: string
  actorLabel?: string | null
  /** By the field's name in the backend's model: due_on. */
  changes?: Record<string, HistoryChange> | null
}

/** A field's change in words: its name, and what it was and is, where the trail says. */
export interface HistoryLine {
  field: string
  label: string
  old?: string
  new?: string
  redacted: boolean
}

/** A name as code writes it, as a person reads it: due_on is "Due on". */
export function readable(name: string): string {
  const words = name.replace(/[_.]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** The action of an event: "updated" of "order.updated". */
export function actionOf(event: string): string {
  return event.slice(event.lastIndexOf('.') + 1)
}

/** What a yes and a no are called, in the reader's language. */
export interface HistoryWords {
  yes: string
  no: string
}

function said(
  field: string,
  value: unknown,
  format: ((field: string, value: unknown) => string | undefined) | undefined,
  words: HistoryWords | undefined,
): string | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const formatted = format?.(field, value)
  if (formatted !== undefined) return formatted
  if (Array.isArray(value)) {
    return value.map((each) => said(field, each, undefined, words) ?? '').join(', ')
  }
  if (typeof value === 'boolean' && words) return value ? words.yes : words.no
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

/**
 * An entry's changes as lines, in the order the trail has them. A change from nothing to
 * nothing, as an empty text to none is, is left out. A yes or a no is said in the words given,
 * and as it is stored without them.
 */
export function historyLines(
  entry: HistoryEntry,
  fields: Record<string, string> = {},
  format?: (field: string, value: unknown) => string | undefined,
  words?: HistoryWords,
): HistoryLine[] {
  const lines: HistoryLine[] = []
  for (const [field, change] of Object.entries(entry.changes ?? {})) {
    const label = fields[`${entry.recordKind}.${field}`] ?? fields[field] ?? readable(field)
    if (change.redacted) {
      lines.push({ field, label, redacted: true })
      continue
    }
    const old = said(field, change.old, format, words)
    const next = said(field, change.new, format, words)
    if (old === undefined && next === undefined) continue
    lines.push({ field, label, old, new: next, redacted: false })
  }
  return lines
}
