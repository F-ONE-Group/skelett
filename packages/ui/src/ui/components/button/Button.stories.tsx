import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'

const meta = { title: 'Skelett/Components/Button', component: Button } satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <>
      <Button>Save</Button> <Button variant="outline">Cancel</Button>{' '}
      <Button loading>Saving</Button>
    </>
  ),
}
