import type { Meta, StoryObj } from '@storybook/react-vite'
import { ScrollArea } from './ScrollArea'

const meta = { title: 'Skelett/Components/ScrollArea', component: ScrollArea } satisfies Meta<
  typeof ScrollArea
>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <ScrollArea style={{ height: 160, width: 280 }}>
      {Array.from({ length: 20 }, (_, i) => (
        <p key={i}>Shipment {i + 1}</p>
      ))}
    </ScrollArea>
  ),
}
