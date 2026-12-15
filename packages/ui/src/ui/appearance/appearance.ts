export type Appearance = 'light' | 'dark' | 'system'
export type ResolvedAppearance = Exclude<Appearance, 'system'>

const systemAppearanceQuery = '(prefers-color-scheme: dark)'

export function getSystemAppearance(): ResolvedAppearance {
  return window.matchMedia(systemAppearanceQuery).matches ? 'dark' : 'light'
}

export function resolveAppearance(appearance: Appearance): ResolvedAppearance {
  return appearance === 'system' ? getSystemAppearance() : appearance
}

export function subscribeToSystemAppearance(onChange: () => void): () => void {
  const preference = window.matchMedia(systemAppearanceQuery)
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}

/** Sets the document appearance with all colors switching at once, not through transitions. */
export function applyAppearance(appearance: string | undefined): void {
  const root = document.documentElement
  if (root.dataset.appearance === appearance) return

  root.dataset.appearanceChanging = ''
  if (appearance === undefined) delete root.dataset.appearance
  else root.dataset.appearance = appearance
  // Reading layout flushes styles while base.css disables transitions.
  root.getBoundingClientRect()
  delete root.dataset.appearanceChanging
}
