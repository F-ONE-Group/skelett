/**
 * The first readable message among a field's or form's errors. Validators may return strings,
 * Standard Schema issues ({ message }), or lists of either.
 */
export function firstMessage(errors: readonly unknown[]): string | undefined {
  for (const error of errors.flat()) {
    if (typeof error === 'string' && error) return error
    if (error && typeof error === 'object' && 'message' in error) {
      const { message } = error
      if (typeof message === 'string' && message) return message
    }
  }
  return undefined
}
