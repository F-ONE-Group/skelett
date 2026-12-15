import type { Meta, StoryObj } from '@storybook/react-vite'
import { Label } from './Label'

const meta = { title: 'Skelett/Components/Label', component: Label } satisfies Meta<typeof Label>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Label htmlFor="reference">
      Reference <input id="reference" />
    </Label>
  ),
}
