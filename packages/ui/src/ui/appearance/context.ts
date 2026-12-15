import { createContext } from 'react'
import type { Appearance, ResolvedAppearance } from './appearance'

export type AppearanceContextValue = Readonly<{
  appearance: Appearance
  resolvedAppearance: ResolvedAppearance
  setAppearance: (appearance: Appearance) => void
}>

export const AppearanceContext = createContext<AppearanceContextValue | null>(null)
