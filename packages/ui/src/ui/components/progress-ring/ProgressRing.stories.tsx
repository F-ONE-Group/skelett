import type { Meta, StoryObj } from '@storybook/react-vite'
import { Notice } from '../notice'
import { ProgressRing } from './ProgressRing'

const meta = {
  title: 'Skelett/Components/ProgressRing',
  component: ProgressRing,
} satisfies Meta<typeof ProgressRing>
export default meta
type Story = StoryObj<typeof meta>

export const Underway: Story = { args: { done: 2, total: 6, label: 'Formalities settled' } }

export const Done: Story = { args: { done: 6, total: 6, label: 'Formalities settled' } }

/** At the head of a step, in place of the Notice's icon: the count and what it means. */
export const InNotice: Story = {
  args: Underway.args,
  render: (args) => (
    <div style={{ maxWidth: 400 }}>
      <Notice icon={<ProgressRing {...args} />} title="4 to settle">
        Neumann files 3, you bring the rest. Tap one to change who does it.
      </Notice>
    </div>
  ),
}
