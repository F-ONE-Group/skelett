import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from './Badge'

const meta = { title: 'Skelett/Components/Badge', component: Badge } satisfies Meta<typeof Badge>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <>
      <Badge>New</Badge>{' '}
      <Badge variant="soft" intent="success">
        Delivered
      </Badge>
    </>
  ),
}
