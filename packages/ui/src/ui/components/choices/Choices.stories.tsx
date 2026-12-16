import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Choices } from './Choices'
import type { ChoiceOption } from './Choices'

const meta = {
  title: 'Skelett/Components/Choices',
  component: Choices,
  decorators: [(Story) => <div style={{ maxInlineSize: '40rem' }}>{Story()}</div>],
} satisfies Meta<typeof Choices>

export default meta
type Story = StoryObj<typeof meta>

function Chooser({
  options,
  initial = null,
}: {
  options: ChoiceOption[]
  initial?: string | null
}) {
  const [value, setValue] = useState(initial)
  return <Choices aria-label="Choose" value={value} options={options} onValueChange={setValue} />
}

/** Two choices stand side by side, down to a phone's width. */
export const Two: Story = {
  args: { value: null, options: [], onValueChange: () => {} },
  render: () => (
    <Chooser
      options={[
        { value: 'eu', label: 'To the EU', description: 'Leaves Great Britain for France' },
        { value: 'uk', label: 'To the UK', description: 'Leaves France for Great Britain' },
      ]}
    />
  ),
}

/** More fill as many columns as fit; a badge marks the suggestion, and one can be disabled. */
export const Several: Story = {
  args: { value: null, options: [], onValueChange: () => {} },
  render: () => (
    <Chooser
      initial="neumann"
      options={[
        {
          value: 'neumann',
          label: 'Neumann files it',
          badge: 'Suggested',
          description: 'Prepared from your papers.',
        },
        { value: 'you', label: 'I have it already', description: 'Your customs agent lodged it.' },
        { value: 'later', label: 'Order it', description: 'Coming later.', disabled: true },
      ]}
    />
  ),
}
