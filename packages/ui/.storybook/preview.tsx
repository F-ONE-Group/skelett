import type { Preview } from '@storybook/react-vite'
import { germanMessages, LocaleContext, SkelettProvider } from '../src/public'
import type { Appearance } from '../src/public'
import { Brand } from './Brand'

// Skelett as it is without an app's theme: its neutral defaults, or with a brand's scale.
const preview: Preview = {
  globalTypes: {
    appearance: {
      description: 'Skelett appearance',
      toolbar: { title: 'Appearance', icon: 'mirror', items: ['system', 'light', 'dark'] },
    },
    brand: {
      description: "A brand, as an app's theme declares one",
      toolbar: { title: 'Brand', icon: 'paintbrush', items: ['none', 'indigo'] },
    },
    locale: {
      description: "Locale for formatting, and the language of Skelett's own texts",
      toolbar: { title: 'Locale', icon: 'globe', items: ['de-AT', 'en-GB', 'en-US'] },
    },
  },
  initialGlobals: { appearance: 'system', locale: 'en-GB', brand: 'none' },
  decorators: [
    (Story, { globals }) => (
      <SkelettProvider
        appearance={globals.appearance as Appearance}
        messages={(globals.locale as string).startsWith('de') ? germanMessages : undefined}
      >
        <LocaleContext value={globals.locale as string}>
          <Brand brand={globals.brand as string} />
          <Story />
        </LocaleContext>
      </SkelettProvider>
    ),
  ],
}

export default preview
