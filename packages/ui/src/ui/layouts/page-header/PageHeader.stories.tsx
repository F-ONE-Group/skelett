import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageHeader } from './PageHeader'

const meta = {
  title: 'Skelett/Layouts/PageHeader',
  component: PageHeader,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

/** A page's heading, lined up with its content, and its controls at the end. */
export const Titled: Story = {
  parameters: { layout: 'padded' },
  args: { title: 'Order 849402', actions: <button type="button">Save</button> },
}

/** Its items in a line, as above the page's content. */
export const Basic: Story = {
  args: {
    children: (
      <>
        <span>Menu</span>
        <span>Example app</span>
      </>
    ),
  },
}
