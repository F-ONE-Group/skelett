import type { Meta, StoryObj } from '@storybook/react-vite'
import { ToggleGroup, ToggleGroupItem } from './ToggleGroup'

const meta = { title: 'Skelett/Components/ToggleGroup', component: ToggleGroup } satisfies Meta<
  typeof ToggleGroup
>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <ToggleGroup aria-label="Alignment" variant="outline" defaultValue={['left']}>
      <ToggleGroupItem value="left">Left</ToggleGroupItem>
      <ToggleGroupItem value="right">Right</ToggleGroupItem>
    </ToggleGroup>
  ),
}
