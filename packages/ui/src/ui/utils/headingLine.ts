/**
 * Marks the line a heading stands in: a page's header, a section's, the bar over an open record.
 * What stands at its end, such as an ActionGroup, asks how wide the line is, where its own
 * place in the line is only as wide as itself.
 */
export const headingLine = { 'data-heading-line': '' } as const

/** The heading line the element stands in, if it stands in one. */
export function headingLineOf(element: Element): HTMLElement | null {
  return element.closest<HTMLElement>('[data-heading-line]')
}
