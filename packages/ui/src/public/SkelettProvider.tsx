import type { ReactNode } from 'react'
import { FormMessagesContext } from '../form/messages'
import { AppearanceProvider } from '../ui/appearance/AppearanceProvider'
import type { Appearance } from '../ui/appearance/appearance'
import { ComponentMessagesContext } from '../ui/components/messages'
import { ToastProvider } from '../ui/components/toast/Toast'
import { LayoutMessagesContext } from '../ui/layouts/messages'
import { englishMessages } from './messages'
import type { SkelettMessages } from './messages'

export type SkelettProviderProps = {
  /** Omit to use the saved preference. Passing a value disables framework persistence. */
  appearance?: Appearance
  /** Receives requested changes, including those made through useAppearance(). */
  onAppearanceChange?: (appearance: Appearance) => void
  /**
   * Skelett's own texts in the app's language, by group (see SkelettMessages). English stands
   * for each text left out, and for all of them without messages.
   */
  messages?: { [Group in keyof SkelettMessages]?: Partial<SkelettMessages[Group]> }
  children: ReactNode
}

/** Document-wide runtime services for Skelett. Mount once at the application root. */
export function SkelettProvider({
  appearance,
  onAppearanceChange,
  messages,
  children,
}: SkelettProviderProps) {
  const texts = messages ? withEnglish(messages) : englishMessages
  return (
    <ComponentMessagesContext value={texts}>
      <LayoutMessagesContext value={texts}>
        <FormMessagesContext value={texts}>
          <AppearanceProvider appearance={appearance} onAppearanceChange={onAppearanceChange}>
            <ToastProvider>{children}</ToastProvider>
          </AppearanceProvider>
        </FormMessagesContext>
      </LayoutMessagesContext>
    </ComponentMessagesContext>
  )
}

function withEnglish(messages: NonNullable<SkelettProviderProps['messages']>): SkelettMessages {
  const groups = Object.keys(englishMessages) as (keyof SkelettMessages)[]
  // Each group starts from its own English, so it is of its group's type; the entries lose that.
  return Object.fromEntries(
    groups.map((group) => [group, { ...englishMessages[group], ...given(messages[group]) }]),
  ) as unknown as SkelettMessages
}

// A text given as undefined is one left out, as a language still being written has them: the
// English stands, where spreading it would put undefined in the English's place.
function given<Texts extends object>(texts: Texts | undefined): Partial<Texts> {
  return Object.fromEntries(
    Object.entries(texts ?? {}).filter(([, text]) => text !== undefined),
  ) as Partial<Texts>
}
