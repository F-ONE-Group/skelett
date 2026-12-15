import { createContext, use } from 'react'

/**
 * The BCP 47 locale for formatting, such as "de-AT". Provide it once near the root with
 * <LocaleContext value={locale}>; without a provider every consumer gets "en-US".
 */
export const LocaleContext = createContext('en-US')

export function useLocale(): string {
  return use(LocaleContext)
}
