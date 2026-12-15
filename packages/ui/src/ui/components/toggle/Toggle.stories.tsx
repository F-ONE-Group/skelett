import type { Meta, StoryObj } from '@storybook/react-vite'
import { Toggle } from './Toggle'

const meta = { title: 'Skelett/Components/Toggle', component: Toggle } satisfies Meta<typeof Toggle>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <>
      <Toggle>Bold</Toggle>{' '}
      <Toggle variant="outline" defaultPressed>
        Italic
      </Toggle>
    </>
  ),
}
