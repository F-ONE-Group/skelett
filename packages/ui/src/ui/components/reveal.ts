import { reveal } from '../utils/reveal'

export { reveal }

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

export interface FocusFieldOptions {
  /** Where to look for the field. @default document */
  within?: ParentNode
  /**
   * How long to wait for the field to be there, in milliseconds: what the app opens for it,
   * such as a step or a sheet, mounts it a moment later. @default 1000
   */
  wait?: number
}

/**
 * Leads to the field of this name, as "Show me" or a check's finding does: waits for it to be
 * on the page, has what hides it show it, scrolls it into the middle and focuses its control. The
 * name is the field's data-name, or one of several it lists. The app opens the step or the
 * sheet the field is in before or while it calls this. False where no such field came.
 */
export async function focusField(
  name: string,
  { within = document, wait = 1000 }: FocusFieldOptions = {},
): Promise<boolean> {
  const selector = `[data-name~="${CSS.escape(name)}"]`
  const until = performance.now() + wait
  let field = within.querySelector<HTMLElement>(selector)
  while (!field && performance.now() < until) {
    await nextFrame()
    field = within.querySelector<HTMLElement>(selector)
  }
  if (!field) return false
  // What opened is laid out by the frame after next.
  if (reveal(field)) {
    await nextFrame()
    await nextFrame()
  }
  const target = field.querySelector<HTMLElement>('input, textarea, button:not(:disabled)') ?? field
  field.scrollIntoView({ block: 'center', behavior: 'smooth' })
  target.focus({ preventScroll: true })
  return true
}
