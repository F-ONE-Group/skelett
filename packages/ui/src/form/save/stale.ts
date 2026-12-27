import { evaluate } from '@tanstack/react-form'
import type { Issue } from './issues'

/** Whether the save was refused because the record changed since it was read: the API's code. */
export function isStale(error: unknown): boolean {
  return !!error && typeof error === 'object' && (error as { code?: unknown }).code === 'stale'
}

/** What a field says that somebody else changed too. */
export interface StaleWords {
  /** With their value, where it is a text or a number. */
  theirs: (value: string) => string
  /** Where their value is not said in a line: none, a yes or a no, a list or an object. */
  theirsUnsaid: string
}

/**
 * What a record's form does with the record somebody else stored since the form opened it, from
 * the record as it was opened, as this person has it now, and as it is stored: the fields that
 * take theirs, which this person left as they were opened, and an issue on each field both
 * changed, to different values, which keeps this person's and says theirs.
 *
 * A field is one of the record's own, by its name: a list or an object is one field, compared
 * by its values and taken whole. Where both changed something inside it, a different row each,
 * the whole of it is a field both changed.
 */
export function takeTheirs(
  opened: Record<string, unknown>,
  mine: Record<string, unknown>,
  theirs: Record<string, unknown>,
  words: StaleWords,
): { taken: string[]; issues: Issue[] } {
  const taken: string[] = []
  const issues: Issue[] = []
  for (const [name, value] of Object.entries(theirs)) {
    if (evaluate(mine[name], opened[name])) taken.push(name)
    else if (!evaluate(value, opened[name]) && !evaluate(value, mine[name])) {
      const said = typeof value === 'number' ? String(value) : value
      issues.push({
        path: [name],
        message: typeof said === 'string' && said ? words.theirs(said) : words.theirsUnsaid,
      })
    }
  }
  return { taken, issues }
}
