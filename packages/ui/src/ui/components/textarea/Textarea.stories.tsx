import type { Meta, StoryObj } from '@storybook/react-vite'
import { Textarea } from './Textarea'

const meta = { title: 'Skelett/Components/Textarea', component: Textarea } satisfies Meta<
  typeof Textarea
>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <Textarea aria-label="Instructions" placeholder="Delivery instructions" />,
}
