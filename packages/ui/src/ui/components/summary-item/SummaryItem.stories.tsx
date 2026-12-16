import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { Badge } from '../badge'
import { SummaryItem } from './SummaryItem'

const meta = {
  title: 'Skelett/Components/SummaryItem',
  component: SummaryItem,
  decorators: [(Story) => <div style={{ maxInlineSize: '28rem' }}>{Story()}</div>],
} satisfies Meta<typeof SummaryItem>

export default meta
type Story = StoryObj<typeof meta>

/** What is left to do: in the warning colour, with what it waits for. */
export const ToDo: Story = {
  args: {
    title: 'UK import',
    description: 'Clears the goods into the UK.',
    intent: 'warning',
    status: (
      <Badge variant="soft" intent="warning">
        Upload
      </Badge>
    ),
    onClick: fn(),
  },
}

export const Settled: Story = {
  args: {
    title: 'GMR',
    description: 'The truck’s pass through the UK border.',
    intent: 'success',
    status: (
      <Badge variant="soft" intent="success">
        Accepted
      </Badge>
    ),
    onClick: fn(),
  },
}

/** Not needed, still to be opened, such as to change that. */
export const Muted: Story = {
  args: {
    title: 'ICS2',
    description: 'Already lodged by your agent.',
    muted: true,
    status: (
      <Badge variant="soft" intent="neutral">
        Not needed
      </Badge>
    ),
    onClick: fn(),
  },
}
