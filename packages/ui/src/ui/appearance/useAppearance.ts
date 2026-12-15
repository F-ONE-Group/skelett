import { useContext } from 'react'
import { AppearanceContext } from './context'
import type { AppearanceContextValue } from './context'

export function useAppearance(): AppearanceContextValue {
  const appearance = useContext(AppearanceContext)

  if (appearance === null) {
    throw new Error('useAppearance must be used inside SkelettProvider.')
  }

  return appearance
}
