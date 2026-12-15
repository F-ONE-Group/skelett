import type { Meta, StoryObj } from '@storybook/react-vite'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './Select'

const meta = { title: 'Skelett/Components/Select', component: Select } satisfies Meta<typeof Select>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Select defaultValue="road">
      <SelectTrigger aria-label="Transport mode">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="road">Road</SelectItem>
        <SelectItem value="rail">Rail</SelectItem>
      </SelectContent>
    </Select>
  ),
}
