type ClassValue = string | false | null | undefined

/** Joins the truthy class names with spaces. */
export function cx(...classNames: ClassValue[]): string {
  return classNames.filter(Boolean).join(' ')
}

/**
 * Prepends Skelett classes to a Base UI className prop.
 * Base UI also accepts a callback receiving component state, so callbacks stay callbacks.
 */
export function mergeClassName<State>(
  base: string,
  className: string | ((state: State) => string | undefined) | undefined,
): string | ((state: State) => string) {
  if (typeof className === 'function') return (state) => cx(base, className(state))
  return cx(base, className)
}
