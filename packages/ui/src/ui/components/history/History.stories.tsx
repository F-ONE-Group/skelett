import type { Meta, StoryObj } from '@storybook/react-vite'
import { Panel } from '../../layouts/panel'
import { History } from './History'
import type { HistoryEntry } from './historyLines'

const meta = {
  title: 'Skelett/Components/History',
  component: History,
} satisfies Meta<typeof History>

export default meta
type Story = StoryObj<typeof meta>

/** An order's history as the backend's audit trail gives it, the newest first. */
const entries: HistoryEntry[] = [
  {
    id: 'audt_5',
    occurredAt: '2026-12-22T15:41:00Z',
    event: 'order.released',
    recordKind: 'order',
    actorKind: 'person',
    actorLabel: 'Max Huber',
  },
  {
    id: 'audt_4',
    occurredAt: '2026-12-22T09:12:00Z',
    event: 'order_line.deleted',
    recordKind: 'order_line',
    recordLabel: '4 pallets of tiles',
    actorKind: 'key',
    actorLabel: "The warehouse's system",
    changes: { description: { old: '4 pallets of tiles' }, weight_kg: { old: 1800 } },
  },
  {
    id: 'audt_3',
    occurredAt: '2026-12-21T18:00:00Z',
    event: 'order.updated',
    recordKind: 'order',
    actorKind: 'system',
    changes: { status: { old: 'draft', new: 'confirmed' } },
  },
  {
    id: 'audt_2',
    occurredAt: '2026-12-21T11:30:00Z',
    event: 'order.updated',
    recordKind: 'order',
    actorKind: 'person',
    actorLabel: 'Anna Huber',
    changes: {
      price: { old: '1100.00', new: '1250.00' },
      due_on: { old: null, new: '2027-01-31' },
      instructions: { old: 'Call before delivery', new: null },
      is_urgent: { old: false, new: true },
      access_code: { redacted: true },
    },
  },
  {
    id: 'audt_1',
    occurredAt: '2026-12-20T08:05:00Z',
    event: 'order.created',
    recordKind: 'order',
    actorKind: 'person',
    actorLabel: 'Anna Huber',
    changes: { customer_id: { new: 'cust_huber' }, price: { new: '1100.00' } },
  },
]

/**
 * What happened to an order, in a panel of its page: who did what and when, and each field from
 * what to what. The app names its fields as its form does and says a price as money; a field it
 * does not name reads as its name does, and a yes or a no in the reader's words. A part of the
 * order says which one it is, a secret that it changed and no more, and what nobody did by hand
 * is the system's.
 */
export const OfARecord: Story = {
  args: {
    entries,
    events: { 'order.released': 'Released to the carrier', 'order_line.deleted': 'Line removed' },
    fields: { due_on: 'Due', customer_id: 'Customer', weight_kg: 'Weight (kg)' },
    formatValue: (field, value) =>
      field === 'price'
        ? `€ ${String(value)}`
        : field === 'customer_id'
          ? 'Huber Logistik'
          : undefined,
  },
  render: (args) => (
    <div style={{ maxInlineSize: '24rem' }}>
      <Panel title="History" count={args.entries.length}>
        <History {...args} />
      </Panel>
    </div>
  ),
}

/** Without a word from the app: events by their action, fields by their names, values as stored. */
export const Unnamed: Story = {
  args: { entries },
  render: OfARecord.render,
}

/** A record nothing has happened to yet. */
export const Empty: Story = {
  args: { entries: [] },
  render: OfARecord.render,
}
