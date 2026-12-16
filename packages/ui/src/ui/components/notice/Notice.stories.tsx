import type { Meta, StoryObj } from '@storybook/react-vite'
import { Notice } from './Notice'

const meta = { title: 'Skelett/Components/Notice', component: Notice } satisfies Meta<typeof Notice>
export default meta
type Story = StoryObj<typeof meta>

export const Warning: Story = {
  args: {
    intent: 'warning',
    title: '3 things to correct',
    children: 'You can still file; an authority may refuse what is open, and you correct it here.',
  },
}

export const Success: Story = {
  args: {
    intent: 'success',
    title: 'Everything checks out',
    children: 'Have a last look, then file.',
  },
}

export const Danger: Story = {
  args: {
    intent: 'danger',
    title: 'ELO refused',
    children: 'The French customs know no export declaration 26AT320000E0418275.',
  },
}
