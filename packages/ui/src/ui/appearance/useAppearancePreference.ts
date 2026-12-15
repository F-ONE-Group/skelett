import { useCallback, useEffect, useState } from 'react'
import { isAppearanceStorageEvent, readAppearance, saveAppearance } from './preference'
import type { Appearance } from './appearance'

/** Controlled providers never read or write the saved preference. */
export function useAppearancePreference(
  controlledAppearance: Appearance | undefined,
  onAppearanceChange: ((appearance: Appearance) => void) | undefined,
) {
  const controlled = controlledAppearance !== undefined
  const [savedAppearance, setSavedAppearance] = useState(() =>
    controlled ? 'system' : readAppearance(),
  )

  const setAppearance = useCallback(
    (appearance: Appearance) => {
      if (!controlled) {
        setSavedAppearance(appearance)
        saveAppearance(appearance)
      }
      onAppearanceChange?.(appearance)
    },
    [controlled, onAppearanceChange],
  )

  useEffect(() => {
    if (controlled) return
    const onStorage = (event: StorageEvent) => {
      if (isAppearanceStorageEvent(event)) setSavedAppearance(readAppearance())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [controlled])

  return { appearance: controlledAppearance ?? savedAppearance, setAppearance }
}
