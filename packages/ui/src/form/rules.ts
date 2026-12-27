/** A record's rules, reported on the field to fix by its name, or undefined when all hold. */
export type FormRules<TRecord> = (record: TRecord) => { fields: Record<string, string> } | undefined

/** No value yet: nothing, or text of spaces alone. A zero and a false are values. */
function isEmpty(value: unknown): boolean {
  return value == null || (typeof value === 'string' && value.trim() === '')
}

/**
 * What is wrong with the record, by field: each required field that is still empty says
 * `required`, and the rules say the rest. A rule's word on a field stands over `required`, so a
 * rule may say why a field is needed.
 */
export function recordErrors<TRecord>(
  record: TRecord,
  required: readonly (keyof TRecord & string)[],
  requiredMessage: string,
  rules?: FormRules<TRecord>,
): { fields: Record<string, string> } | undefined {
  const fields: Record<string, string> = {}
  for (const name of required) {
    if (isEmpty(record[name])) fields[name] = requiredMessage
  }
  Object.assign(fields, rules?.(record)?.fields)
  return Object.keys(fields).length > 0 ? { fields } : undefined
}
