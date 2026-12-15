import type { Preview } from '@storybook/react-vite'
import { LocaleContext, SkelettProvider } from '../src/public'
import type { Appearance } from '../src/public'

// Skelett as it is without an app's theme: its neutral defaults.
const preview: Preview = {
  globalTypes: {
    appearance: {
      description: 'Skelett appearance',
      toolbar: { title: 'Appearance', icon: 'mirror', items: ['system', 'light', 'dark'] },
    },
    locale: {
      description: 'Locale for formatting',
      toolbar: { title: 'Locale', icon: 'globe', items: ['de-AT', 'en-GB', 'en-US'] },
    },
  },
  initialGlobals: { appearance: 'system', locale: 'en-GB' },
  decorators: [
    (Story, { globals }) => (
      <SkelettProvider appearance={globals.appearance as Appearance}>
        <LocaleContext value={globals.locale as string}>
          <Story />
        </LocaleContext>
      </SkelettProvider>
    ),
  ],
}

export default preview
