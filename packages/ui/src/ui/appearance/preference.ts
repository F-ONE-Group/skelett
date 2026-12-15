import { resolveAppearance } from './appearance'
import type { Appearance } from './appearance'
import { appearanceStorageKey as storageKey } from './script'

export function readAppearance(): Appearance {
  try {
    const value = window.localStorage.getItem(storageKey)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // Storage availability does not affect appearance control.
  }
  return 'system'
}

export function saveAppearance(appearance: Appearance): void {
  try {
    window.localStorage.setItem(storageKey, appearance)
  } catch {
    // Preferences can still be changed for the current session.
  }
}

export function isAppearanceStorageEvent(event: StorageEvent): boolean {
  if (event.key !== null && event.key !== storageKey) return false
  try {
    return event.storageArea === window.localStorage
  } catch {
    return false
  }
}

/** Optional startup helper to apply appearance before React renders. */
export function initializeAppearance(appearance: Appearance = readAppearance()): void {
  document.documentElement.dataset.appearance = resolveAppearance(appearance)
}
