import type { ReactNode } from 'react'
import { AppearanceProvider } from '../ui/appearance/AppearanceProvider'
import type { Appearance } from '../ui/appearance/appearance'
import { ToastProvider } from '../ui/components/toast/Toast'

export type SkelettProviderProps = {
  /** Omit to use the saved preference. Passing a value disables framework persistence. */
  appearance?: Appearance
  /** Receives requested changes, including those made through useAppearance(). */
  onAppearanceChange?: (appearance: Appearance) => void
  children: ReactNode
}

/** Document-wide runtime services for Skelett. Mount once at the application root. */
export function SkelettProvider({
  appearance,
  onAppearanceChange,
  children,
}: SkelettProviderProps) {
  return (
    <AppearanceProvider appearance={appearance} onAppearanceChange={onAppearanceChange}>
      <ToastProvider>{children}</ToastProvider>
    </AppearanceProvider>
  )
}
