import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from '../../components/badge'
import { Button } from '../../components/button'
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

/**
 * How the subject stands is one group beside the title, apart from what is done to it: narrow
 * the canvas, and the badges wrap together before the actions do.
 */
export const WithStatus: Story = {
  parameters: { layout: 'padded' },
  args: {
    title: 'Declaration 26AT320000E0418275',
    status: (
      <>
        <Badge variant="soft" intent="warning">
          Test
        </Badge>
        <Badge variant="soft" intent="success">
          Accepted
        </Badge>
        <Badge variant="soft" intent="warning">
          Overdue
        </Badge>
      </>
    ),
    actions: <Button>Save</Button>,
  },
}
