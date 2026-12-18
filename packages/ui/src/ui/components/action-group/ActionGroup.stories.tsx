import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageHeader } from '../../layouts/page-header'
import { ActionGroup, ActionMenu } from './ActionGroup'
import type { Action } from './ActionGroup'

const meta = {
  title: 'Skelett/Components/ActionGroup',
  component: ActionGroup,
} satisfies Meta<typeof ActionGroup>

export default meta
type Story = StoryObj<typeof meta>

const actions: Action[] = [
  { key: 'send', label: 'Send' },
  { key: 'copy', label: 'Copy' },
  { key: 'print', label: 'Print', section: 'more' },
  { key: 'archive', label: 'Archive', section: 'more' },
  { key: 'remove', label: 'Remove', intent: 'danger', section: 'remove' },
]

/**
 * In a page's heading: the main action, the second where the heading is at least 40rem wide,
 * and the rest under More actions. Narrow the canvas and the second joins the menu.
 */
export const InHeading: Story = {
  args: { actions },
  render: (args) => <PageHeader title="Shipment SHP-1042" actions={<ActionGroup {...args} />} />,
}

/** The same heading in a pane 20rem wide: one button, and every other action in the menu. */
export const Narrow: Story = {
  args: { actions },
  render: (args) => (
    <div style={{ inlineSize: '20rem', maxInlineSize: '100%' }}>
      <PageHeader title="Shipment SHP-1042" actions={<ActionGroup {...args} />} />
    </div>
  ),
}

/** All of them under one button, for a list's item, a table's row or a timeline's step. */
export const Menu: Story = {
  args: { actions },
  render: (args) => <ActionMenu actions={args.actions} label="Shipment SHP-1042: actions" />,
}
