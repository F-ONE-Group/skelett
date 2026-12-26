import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { PageHeader } from '../../layouts/page-header'
import { Panel } from '../../layouts/panel'
import { AccessProvider, May } from '../access'
import type { Held } from '../access'
import { InlineField } from '../inline-field'
import { UploadIcon, XIcon } from '../Icons'
import { ToggleGroup, ToggleGroupItem } from '../toggle-group'
import { ActionButton, ActionGroup, ActionMenu } from './ActionGroup'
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

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** A server's refusal, as an API client throws it: its detail is the reason shown. */
const refuse = async (detail: string) => {
  await wait(900)
  throw Object.assign(new Error('409'), { detail })
}

/**
 * Actions that take time. Send runs for a second and says in a toast that it was sent; the
 * others wait meanwhile. Copy is refused: the server's reason stands under the group until
 * Copy is tried again or the message is put away. The page keeps no state for either.
 */
export const Running: Story = {
  args: {
    actions: [
      { key: 'send', label: 'Send', onSelect: () => wait(1200), done: 'Sent to Alpenstahl' },
      { key: 'copy', label: 'Copy', onSelect: () => refuse('Another change is under way') },
      { key: 'print', label: 'Print', section: 'more', onSelect: () => wait(1200) },
      {
        key: 'archive',
        label: 'Archive',
        section: 'more',
        onSelect: () => refuse('A shipment under way cannot be archived'),
      },
    ],
  },
  render: (args) => <PageHeader title="Shipment SHP-1042" actions={<ActionGroup {...args} />} />,
}

let removals = 0

/**
 * An action that asks first. The dialog stays open while it runs. The first time, the server
 * refuses, and the reason stands in the dialog, which stays to try again; the second goes
 * through, and the dialog closes.
 */
export const AsksFirst: Story = {
  args: {
    actions: [
      { key: 'send', label: 'Send', onSelect: () => wait(1200) },
      {
        key: 'remove',
        label: 'Remove',
        intent: 'danger',
        confirm: {
          title: 'Remove shipment SHP-1042?',
          description: 'Its stops and papers go with it. This cannot be undone.',
          cancelLabel: 'Keep',
        },
        onSelect: () =>
          removals++ % 2 === 0 ? refuse('Its invoice is already issued') : wait(1200),
        done: 'Shipment SHP-1042 removed',
      },
    ],
  },
  render: (args) => <PageHeader title="Shipment SHP-1042" actions={<ActionGroup {...args} />} />,
}

/**
 * One action by itself, in a panel's header. Plan again is refused with a reason; Lock asks
 * first. A second action is variant="outline". Send now has an icon, and Take off is an icon
 * alone: while either runs, the spinner stands where the icon was.
 */
export const SingleButtons: Story = {
  args: { actions: [] },
  render: () => (
    <Panel
      title="Plan"
      actions={
        <>
          <ActionButton
            variant="outline"
            size="sm"
            onSelect={() => refuse('The tour has no stops yet')}
            failed="Could not plan the tour"
          >
            Plan again
          </ActionButton>
          <ActionButton
            variant="outline"
            intent="danger"
            size="sm"
            confirm={{ title: 'Lock this account?', description: 'Anna Huber is signed out.' }}
            onSelect={() => wait(1200)}
          >
            Lock
          </ActionButton>
          <ActionButton
            variant="ghost"
            size="sm"
            icon={<UploadIcon data-icon="inline-start" />}
            onSelect={() => wait(1200)}
          >
            Send now
          </ActionButton>
          <ActionButton
            variant="outline"
            size="sm"
            iconOnly
            icon={<XIcon data-icon="" />}
            aria-label="Take off the plan"
            title="Take off the plan"
            onSelect={() => wait(1200)}
          />
        </>
      }
    >
      <InlineField type="dateTime" label="Planned at" value="2026-11-09T08:14:00Z" readOnly />
    </Panel>
  ),
}

/** What each of three people holds, as their session's document lists it. */
const people: Record<string, Held[]> = {
  Viewer: [{ scope: null, permissions: ['shipment.read'] }],
  Dispatcher: [
    { scope: null, permissions: ['shipment.read', 'shipment.send'] },
    { scope: 'vienna', permissions: ['shipment.remove', 'shipment.price'] },
  ],
  Admin: [
    {
      scope: null,
      permissions: ['shipment.read', 'shipment.send', 'shipment.remove', 'shipment.price'],
    },
  ],
}

/**
 * An action says the permission it asks for, and whoever does not hold it is not shown it: the
 * page writes no check. Switch the person: the viewer sees Copy and Print alone, the dispatcher
 * may send everywhere and remove what is Vienna's, which this shipment is, and the admin sees
 * all of it. The price is a panel inside May, which only who may see prices is shown.
 */
export const ByPermission: Story = {
  args: { actions },
  render: function Render() {
    const [person, setPerson] = useState('Dispatcher')
    const guarded: Action[] = [
      { key: 'send', label: 'Send', requires: 'shipment.send' },
      { key: 'copy', label: 'Copy' },
      { key: 'print', label: 'Print', section: 'more' },
      {
        key: 'remove',
        label: 'Remove',
        intent: 'danger',
        section: 'remove',
        requires: { permission: 'shipment.remove', scope: 'vienna' },
      },
    ]
    return (
      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <ToggleGroup
          aria-label="Signed in as"
          variant="outline"
          value={[person]}
          onValueChange={([next]) => next && setPerson(next)}
        >
          {Object.keys(people).map((name) => (
            <ToggleGroupItem key={name} value={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <AccessProvider held={people[person]}>
          <PageHeader title="Shipment SHP-1042" actions={<ActionGroup actions={guarded} />} />
          <div style={{ maxInlineSize: '24rem', display: 'grid', gap: '1rem' }}>
            <Panel title="Route">
              <InlineField readOnly type="string" label="From" value="Vienna" />
              <InlineField readOnly type="string" label="To" value="Hamburg" />
            </Panel>
            <May requires={{ permission: 'shipment.price', scope: 'vienna' }}>
              <Panel
                title="Price"
                actions={
                  <ActionButton size="sm" variant="outline" requires="shipment.price">
                    Reprice everywhere
                  </ActionButton>
                }
              >
                <InlineField readOnly type="string" label="Agreed" value="€ 1.100,00" />
              </Panel>
            </May>
          </div>
        </AccessProvider>
      </div>
    )
  },
}
