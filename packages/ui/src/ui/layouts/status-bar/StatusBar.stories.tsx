import type { Meta, StoryObj } from '@storybook/react-vite'
import { StatusBar } from './StatusBar'

const meta = {
  title: 'Skelett/Layouts/StatusBar',
  component: StatusBar,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof StatusBar>

export default meta
type Story = StoryObj<typeof meta>

/** Its items in a line along the bottom of the app. */
export const Basic: Story = {
  args: {
    children: (
      <>
        <span>Road Austria</span>
        <span>Synced</span>
      </>
    ),
  },
}
