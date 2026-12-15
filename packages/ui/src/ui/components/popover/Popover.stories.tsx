import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
} from './Popover'

const meta = { title: 'Skelett/Components/Popover', component: Popover } satisfies Meta<
  typeof Popover
>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger>Shipment info</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Shipment</PopoverTitle>
          <PopoverDescription>Tracking is available after dispatch.</PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  ),
}
