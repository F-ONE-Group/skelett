import type { Meta, StoryObj } from '@storybook/react-vite'
import { Tooltip, TooltipTrigger, TooltipContent } from './Tooltip'

const meta = { title: 'Skelett/Components/Tooltip', component: Tooltip } satisfies Meta<
  typeof Tooltip
>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger>Tracking</TooltipTrigger>
      <TooltipContent>View shipment tracking</TooltipContent>
    </Tooltip>
  ),
}
