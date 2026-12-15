import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { AppearanceContext } from './context'
import { applyAppearance, getSystemAppearance, subscribeToSystemAppearance } from './appearance'
import type { Appearance } from './appearance'
import { useAppearancePreference } from './useAppearancePreference'

export type AppearanceProviderProps = {
  appearance?: Appearance
  onAppearanceChange?: (appearance: Appearance) => void
  children: ReactNode
}

/** Optional, client-only controller for the appearance of the entire document. */
export function AppearanceProvider({
  appearance: controlledAppearance,
  onAppearanceChange,
  children,
}: AppearanceProviderProps) {
  const { appearance, setAppearance } = useAppearancePreference(
    controlledAppearance,
    onAppearanceChange,
  )
  const systemAppearance = useSyncExternalStore(subscribeToSystemAppearance, getSystemAppearance)
  const resolvedAppearance = appearance === 'system' ? systemAppearance : appearance
  const value = useMemo(
    () => ({ appearance, resolvedAppearance, setAppearance }),
    [appearance, resolvedAppearance, setAppearance],
  )

  useLayoutEffect(() => {
    const previousAppearance = document.documentElement.dataset.appearance
    applyAppearance(resolvedAppearance)

    return () => applyAppearance(previousAppearance)
  }, [resolvedAppearance])

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>
}
