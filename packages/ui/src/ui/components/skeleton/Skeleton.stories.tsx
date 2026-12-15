import type { Meta, StoryObj } from '@storybook/react-vite'
import { Skeleton } from './Skeleton'

const meta = { title: 'Skelett/Components/Skeleton', component: Skeleton } satisfies Meta<
  typeof Skeleton
>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div aria-busy="true" aria-label="Loading" style={{ width: 280 }}>
      <Skeleton style={{ height: 24, width: '60%' }} />
      <Skeleton style={{ height: 16 }} />
    </div>
  ),
}
