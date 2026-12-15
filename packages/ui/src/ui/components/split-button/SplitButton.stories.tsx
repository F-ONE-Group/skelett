import type { Meta, StoryObj } from '@storybook/react-vite'
import { SplitButton } from './SplitButton'

const meta = { title: 'Skelett/Components/SplitButton', component: SplitButton } satisfies Meta<
  typeof SplitButton
>
export default meta
type Story = StoryObj<typeof meta>

const options = [
  { value: 'save', label: 'Save' },
  { value: 'draft', label: 'Save as draft' },
] as const

export const Default: Story = {
  args: { options, switchLabel: 'How to save' },
  render: () => (
    <>
      <SplitButton options={options} switchLabel="How to save" />{' '}
      <SplitButton options={options} switchLabel="How to save" variant="outline" />{' '}
      <SplitButton options={options} switchLabel="How to save" defaultValue="draft" loading />
    </>
  ),
}
